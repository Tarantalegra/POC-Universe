"use client";
// Запис у браузері: MediaRecorder віддає шматки кожні 3 с, і вони одразу лягають в IndexedDB,
// тому перезавантаження чи обрив не губить запис.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MicOff, Pause, Play } from "lucide-react";
import { cn } from "cn";
import { btn, card, Screen, Tag } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { guard } from "@/config";
import { fmtTime } from "@/lib/format";
import { deleteAudio, keepStorage, saveChunk } from "@/lib/idb";
import { limitView, startOfRecording } from "@/lib/limits";
import { drop } from "@/lib/sound";
import { getState, recLangOf, setState, useStore, type Job } from "@/lib/store";

const waveHeights = Array.from({ length: 30 }, (_, i) => Math.round(16 + Math.abs(Math.sin(i * 1.7)) * 60));
const mimeTypes = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"];

type Phase = "starting" | "recording" | "paused" | "denied" | "unsupported";
type After = "process" | "paywall";

const patchJob = (id: string, patch: Partial<Job>) => setState((s) => (s.job?.id === id ? { job: { ...s.job, ...patch } } : {}));

export function RecordScreen() {
  const t = useT();
  const s = useStore();
  const router = useRouter();
  const toast = useToast();
  const [phase, setPhase] = useState<Phase>("starting");
  const [elapsed, setElapsed] = useState(0);
  const [limit, setLimit] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Телефон може «приглушити» мікрофон (фонова вкладка, згаслий екран): запис тоді пише тишу.
  const [micAlert, setMicAlert] = useState<null | "muted" | "silent">(null);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const orb = useRef<HTMLDivElement>(null);
  const control = useRef<{ pause: () => void; resume: () => void; finish: (after: After) => void } | null>(null);
  const texts = useRef(t);
  useEffect(() => {
    texts.current = t;
  }, [t]);

  const left = limit === null ? null : Math.max(0, limit - elapsed);

  const begin = useCallback(
    async (isCancelled: () => boolean) => {
      // Без згоди (прямий перехід за адресою) запис не починається.
      if (!getState().consent) return router.replace("/notes");
      if (getState().job) return router.replace("/processing");
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return setPhase("unsupported");
      // З ?demo=1 запис зупиняється на межі безкоштовних хвилин, інакше - лише на технічному максимумі.
      const enforced = getState().demo;
      const free = limitView(getState(), Date.now()).leftSec;
      if (enforced && free <= 0) return router.replace("/paywall?why=limit");
      const available = enforced ? free : guard.maxAudioMin * 60;

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, channelCount: 1 } });
      } catch {
        if (!isCancelled()) setPhase("denied");
        return;
      }
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (isCancelled() || getState().job) return release();

      const mimeType = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m));
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
      } catch {
        release();
        return setPhase("unsupported");
      }

      keepStorage();
      const id = crypto.randomUUID();
      let seq = 0;
      let writes: Promise<unknown> = Promise.resolve();
      let activeMs = 0;
      let since = performance.now();
      let after: After | null = null;
      let storageFailed = false;
      const seconds = () => (activeMs + (recorder.state === "recording" ? performance.now() - since : 0)) / 1000;

      recorder.ondataavailable = (e) => {
        if (!e.data.size) return;
        const part = seq++;
        writes = writes.then(() => saveChunk(id, part, e.data)).catch(() => {
          if (!storageFailed) {
            storageFailed = true;
            toast(texts.current.newNote.noStorage);
          }
        });
      };

      // Рівень звуку для смужок.
      let frame = 0;
      let audioContext: AudioContext | null = null;
      let analyser: AnalyserNode | null = null;
      try {
        audioContext = new AudioContext();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        audioContext.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        let level = 0;
        const draw = () => {
          analyser!.getByteTimeDomainData(data);
          const rms = Math.sqrt(data.reduce((sum, v) => sum + (v - 128) ** 2, 0) / data.length) / 128;
          level = recorder.state === "recording" ? Math.max(Math.min(1, rms * 6), level * 0.85) : level * 0.85;
          if (orb.current) {
            orb.current.style.transform = `scale(${0.75 + level * 0.7})`;
            orb.current.style.opacity = String(0.2 + level * 0.5);
          }
          bars.current.forEach((bar, i) => bar && (bar.style.transform = `scaleY(${0.1 + level * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.3 + performance.now() / 180)))})`));
          frame = requestAnimationFrame(draw);
        };
        draw();
      } catch {}

      let wakeLock: WakeLockSentinel | null = null;
      const keepAwake = () => {
        if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((l) => (wakeLock = l), () => {});
      };
      document.addEventListener("visibilitychange", keepAwake);
      keepAwake();

      // Рівно нульовий сигнал 15 с поспіль - це не тиша в кімнаті, а вимкнений системою мікрофон.
      const floats = new Float32Array(analyser?.fftSize ?? 0);
      let deadSince: number | null = null;
      let shown = -1;
      const tick = setInterval(() => {
        const now = Math.floor(seconds());
        if (now !== shown) {
          shown = now;
          setElapsed(now);
          patchJob(id, { durationSec: now });
        }
        if (analyser && recorder.state === "recording") {
          analyser.getFloatTimeDomainData(floats);
          const dead = floats.every((v) => v === 0);
          deadSince = dead ? (deadSince ?? Date.now()) : null;
          const silent = deadSince !== null && Date.now() - deadSince > 15_000;
          setMicAlert((a) => (silent ? a ?? "silent" : a === "silent" ? null : a));
        }
        if (seconds() >= available) control.current?.finish(enforced ? "paywall" : "process");
      }, 250);

      const cleanup = () => {
        clearInterval(tick);
        cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange", keepAwake);
        wakeLock?.release().catch(() => {});
        audioContext?.close().catch(() => {});
        release();
      };

      recorder.onstop = async () => {
        const duration = Math.round(activeMs / 1000);
        cleanup();
        await writes;
        if (!after) return; // пішли з екрана: запис лишається в «Незавершених»
        if (activeMs < 2000) {
          setState((cur) => (cur.job?.id === id ? { job: null } : {}));
          await deleteAudio(id).catch(() => {});
          toast(texts.current.record.tooShort);
          return router.replace("/notes");
        }
        patchJob(id, { status: "ready", durationSec: duration });
        drop();
        router.replace(after === "paywall" ? "/paywall?why=limit" : "/processing");
      };

      const stop = () => {
        if (recorder.state === "inactive") return;
        if (recorder.state === "recording") activeMs += performance.now() - since;
        recorder.stop();
      };

      control.current = {
        pause() {
          if (recorder.state !== "recording") return;
          activeMs += performance.now() - since;
          recorder.pause();
          setPhase("paused");
        },
        resume() {
          if (recorder.state !== "paused") return;
          since = performance.now();
          recorder.resume();
          setPhase("recording");
        },
        finish(next) {
          if (after) return;
          after = next;
          stop();
        },
      };

      // Дзвінок або від'єднаний мікрофон: обробляємо збережене.
      stream.getAudioTracks()[0]?.addEventListener("ended", () => {
        toast(texts.current.record.interrupted);
        control.current?.finish("process");
      });
      // Мікрофон приглушено: ставимо на паузу, щоб не писати тишу, і продовжуємо, коли він повернувся.
      let pausedByMute = false;
      stream.getAudioTracks()[0]?.addEventListener("mute", () => {
        setMicAlert("muted");
        if (recorder.state === "recording") {
          pausedByMute = true;
          control.current?.pause();
        }
      });
      stream.getAudioTracks()[0]?.addEventListener("unmute", () => {
        setMicAlert(null);
        if (pausedByMute) {
          pausedByMute = false;
          control.current?.resume();
        }
      });

      recorder.start(3000);
      since = performance.now();
      setState((cur) => ({
        ...startOfRecording(cur, Date.now()),
        job: {
          id, source: "record", status: "recording", createdAt: Date.now(), durationSec: 0, mime: recorder.mimeType || mimeType || "audio/webm",
          context: cur.context.trim(), template: cur.template, language: recLangOf(cur), capSec: enforced ? available + 2 : undefined,
        },
        context: "",
      }));
      setLimit(free);
      setPhase("recording");

      return () => {
        control.current = null;
        stop();
      };
    },
    [router, toast],
  );

  // Наступні екрани завантажуємо заздалегідь, щоб «Стоп» спрацював і без інтернету.
  useEffect(() => {
    router.prefetch("/processing");
    router.prefetch("/paywall?why=limit");
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    let leave: (() => void) | undefined;
    const id = setTimeout(async () => {
      const stop = await begin(() => cancelled);
      if (typeof stop !== "function") return;
      if (cancelled) stop();
      else leave = stop;
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
      leave?.();
    };
  }, [begin, attempt]);

  if (phase === "denied" || phase === "unsupported")
    return (
      <Screen className="justify-center gap-4 text-center">
        <MicOff className="mx-auto size-12 text-mute" />
        <h1 className="text-2xl font-extrabold">{phase === "denied" ? t.record.denied : t.record.title}</h1>
        <p className="text-mute">{phase === "denied" ? t.record.deniedHelp : t.record.unsupported}</p>
        {phase === "denied" && (
          <button type="button" className={btn.primary} onClick={() => { setPhase("starting"); setAttempt((a) => a + 1); }}>
            {t.record.retry}
          </button>
        )}
        <Link href="/notes" className={btn.ghost}>{t.note.toNotes}</Link>
      </Screen>
    );

  const paused = phase === "paused";
  const context = s.job?.context;
  const nearLimit = s.demo && left !== null && left <= 30;
  return (
    <Screen>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">{paused ? t.record.paused : t.record.title}</h1>
        <Tag>{t.record.chunks}</Tag>
      </div>
      {context && (
        <p className="rounded-lg bg-brand-dim px-3 py-2 text-[0.8125rem] text-brand-soft">
          <b className="text-brand">{t.record.context}:</b> {context}
        </p>
      )}
      <div className="panel mt-3 py-3">
      <p className="mb-1 text-center font-heading text-6xl font-extrabold tracking-tight tabular-nums" role="timer">{fmtTime(elapsed)}</p>
      {s.demo && (
        <p className="text-center text-mute">
          {t.record.left}: <b className="tabular-nums text-brand">{left === null ? "–" : fmtTime(left)}</b>
        </p>
      )}
      </div>
      <div className="relative -mx-[18px] my-3 flex h-32 shrink-0 items-center justify-center gap-1 overflow-x-clip" aria-hidden="true">
        <div ref={orb} className="voice" />
        {waveHeights.map((h, i) => (
          <i key={i} ref={(el) => { bars.current[i] = el; }} className="relative w-[5px] rounded-full bg-brand shadow-[0_0_10px_var(--b-brand-glow)]" style={{ height: Math.round(h * 1.5), transform: "scaleY(.1)" }} />
        ))}
      </div>
      {phase === "starting" && <p className="mb-2 text-center text-sm">{t.record.starting}</p>}
      <p className={cn(card, "px-3.5 py-3 text-center text-sm", nearLimit && "border-brand text-brand", micAlert && "border-danger font-semibold text-danger")} aria-live="polite">
        {micAlert ? t.record[micAlert] : nearLimit ? t.record.nearLimit : t.record.ios}
      </p>
      {s.demo && (
        <button type="button" disabled={phase === "starting"} className="p-2.5 text-sm text-mute underline disabled:opacity-50" onClick={() => control.current?.finish("paywall")}>
          {t.record.skip}
        </button>
      )}
      <div className="mt-auto grid grid-cols-[1fr_auto_1fr] items-center pt-4">
        <button
          type="button"
          disabled={phase === "starting"}
          onClick={() => (paused ? control.current?.resume() : control.current?.pause())}
          aria-label={paused ? t.record.resume : t.record.pause}
          className="grid size-14 place-items-center justify-self-center rounded-full border border-line bg-card2 disabled:opacity-50"
        >
          {paused ? <Play className="size-6" /> : <Pause className="size-6" />}
        </button>
        <span className="halo relative grid" data-on={phase === "recording"}>
        <button type="button" disabled={phase === "starting"} aria-label={t.record.stop} onClick={() => control.current?.finish("process")} className="relative grid size-[78px] place-items-center rounded-full bg-ink disabled:opacity-50">
          <i className="size-[26px] rounded-[7px] bg-danger" />
        </button>
        </span>
      </div>
      <p className="panel mt-2.5 self-center px-3 py-1 text-center text-xs text-mute">{t.record.stop}</p>
    </Screen>
  );
}
