"use client";
// Фаза 1: лише вигляд і таймер. Справжній запис (MediaRecorder + IndexedDB) - фаза 2.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { cn } from "cn";
import { card, Screen, Tag } from "@/components/app/kit";
import { useT } from "@/components/app/providers";
import { fmtTime } from "@/lib/format";
import { limitView, startOfRecording } from "@/lib/limits";
import { hasConsent, setState, useStore } from "@/lib/store";

const waveHeights = Array.from({ length: 30 }, (_, i) => Math.round(16 + Math.abs(Math.sin(i * 1.7)) * 60));

export function RecordScreen() {
  const t = useT();
  const s = useStore();
  const router = useRouter();
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [freeAtStart, setFreeAtStart] = useState<number | null>(null);
  const left = freeAtStart === null ? null : Math.max(0, freeAtStart - elapsed);

  // Читаємо збережений стан лише в браузері, після гідрації.
  useEffect(() => {
    const id = setTimeout(() => {
      // Без згоди (прямий перехід за адресою) запис не починається.
      if (!hasConsent()) return router.replace("/notes");
      setState((cur) => {
        const patch = startOfRecording(cur, Date.now());
        setFreeAtStart(limitView({ ...cur, ...patch }, Date.now()).leftSec);
        return patch;
      });
    }, 0);
    return () => clearTimeout(id);
  }, [router]);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [paused]);

  useEffect(() => {
    if (left === 0) router.replace("/paywall?why=limit");
  }, [left, router]);

  return (
    <Screen>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">{paused ? t.record.paused : t.record.title}</h1>
        <Tag>{t.record.chunks}</Tag>
      </div>
      {s.context.trim() && (
        <p className="rounded-lg bg-brand-dim px-3 py-2 text-[13px] text-brand-soft">
          <b className="text-brand">{t.record.context}:</b> {s.context}
        </p>
      )}
      <p className="mt-5 mb-1 text-center font-heading text-6xl font-extrabold tracking-tight tabular-nums" role="timer">{fmtTime(elapsed)}</p>
      <p className="text-center text-mute">
        {t.record.left}: <b className="tabular-nums text-brand">{left === null ? "–" : fmtTime(left)}</b>
      </p>
      <div className={cn("my-3 flex h-20 shrink-0 items-center justify-center gap-1", paused && "wave-paused")} aria-hidden="true">
        {waveHeights.map((h, i) => (
          <i key={i} className="wave-bar w-[5px] rounded-full bg-brand" style={{ height: h, animationDelay: `${(i % 7) * 0.12}s` }} />
        ))}
      </div>
      <p className={cn(card, "px-3.5 py-3 text-center text-sm")}>{t.record.ios}</p>
      <p className="mt-2 text-center text-xs text-mute">{t.record.preview}</p>
      <button type="button" className="p-2.5 text-sm text-mute underline" onClick={() => router.replace("/paywall?why=limit")}>{t.record.skip}</button>
      <div className="mt-auto grid grid-cols-[1fr_auto_1fr] items-center pt-4">
        <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? t.record.resume : t.record.pause} className="grid size-14 place-items-center justify-self-center rounded-full border border-line bg-card2">
          {paused ? <Play className="size-6" /> : <Pause className="size-6" />}
        </button>
        <button type="button" aria-label={t.record.stop} onClick={() => router.replace("/processing")} className="grid size-[78px] place-items-center rounded-full bg-ink">
          <i className="size-[26px] rounded-[7px] bg-danger" />
        </button>
      </div>
      <p className="mt-2.5 text-center text-xs text-mute">{t.record.stop}</p>
    </Screen>
  );
}
