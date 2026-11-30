"use client";
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import { useHydrated, useT } from "@/components/app/providers";
import { fmtTime } from "@/lib/format";

const rates = [1, 1.5, 2];

// Поточна секунда міняється 10 разів на секунду: на неї підписуються лише ті, кому вона потрібна.
function createClock() {
  let value = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: number) {
      if (next === value) return;
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
}

// Спільне керування звуком нотатки: нижній плеєр, репліки й картка «Хто тут був?».
export function useAudio() {
  const ref = useRef<HTMLAudioElement>(null);
  const stopAt = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [clock] = useState(createClock);
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);

  // timeupdate приходить лише кілька разів за секунду - для слів цього замало.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => ref.current && clock.set(ref.current.currentTime), 100);
    return () => clearInterval(id);
  }, [playing, clock]);

  const play = () => {
    ref.current?.play().catch(() => setPlaying(false));
  };

  const controls = {
    playing,
    subscribe: clock.subscribe,
    getTime: clock.get,
    rate,
    volume,
    changeVolume(value: number) {
      if (ref.current) ref.current.volume = value;
      setVolume(value);
    },
    toggle() {
      stopAt.current = null;
      if (ref.current?.paused) play();
      else ref.current?.pause();
    },
    seek(sec: number) {
      stopAt.current = null;
      if (ref.current) ref.current.currentTime = sec;
      clock.set(sec);
    },
    playFrom(start: number, end?: number) {
      if (!ref.current) return;
      stopAt.current = end ?? null;
      ref.current.currentTime = start;
      play();
    },
    nextRate() {
      const next = rates[(rates.indexOf(rate) + 1) % rates.length];
      if (ref.current) ref.current.playbackRate = next;
      setRate(next);
    },
    events: {
      onPlay: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onTimeUpdate: () => {
        const el = ref.current;
        if (!el) return;
        clock.set(el.currentTime);
        if (stopAt.current !== null && el.currentTime >= stopAt.current) {
          stopAt.current = null;
          el.pause();
        }
      },
    },
  };

  // ref віддаємо окремо, щоб стан плеєра можна було читати під час рендеру.
  return [ref, controls] as const;
}

export type Audio = ReturnType<typeof useAudio>[1];

// Компонент перемальовується лише тоді, коли змінюється вибране з поточної секунди.
export function useAudioTime<T extends number | string | boolean>(audio: Audio, select: (sec: number) => T): T {
  return useSyncExternalStore(
    audio.subscribe,
    () => select(audio.getTime()),
    () => select(0),
  );
}

// На iPhone гучність керується лише кнопками телефона: там повзунок не показуємо.
let volumeCheck: boolean | undefined;
function volumeSupported() {
  if (volumeCheck === undefined) {
    const probe = document.createElement("audio");
    probe.volume = 0.5;
    volumeCheck = probe.volume === 0.5 && !/iPhone|iPad|iPod/.test(navigator.userAgent);
  }
  return volumeCheck;
}

export function Player({ audioRef, audio, src, durationSec, lost }: { audioRef: RefObject<HTMLAudioElement | null>; audio: Audio; src?: string; durationSec: number; lost?: React.ReactNode }) {
  const t = useT();
  const hydrated = useHydrated(); // перевірка гучності потребує браузера
  const second = useAudioTime(audio, Math.floor);
  const VolumeIcon = audio.volume === 0 ? VolumeX : audio.volume < 0.5 ? Volume1 : Volume2;
  return (
    <div className="glass shrink-0 border-t border-line px-[18px] pt-1.5 pb-[calc(8px+env(safe-area-inset-bottom,0px))] text-[0.8125rem] text-mute">
      {lost ?? (
      <div className="flex items-center gap-3">
      {src && <audio ref={audioRef} src={src} preload="metadata" {...audio.events} />}
      <span className="halo relative grid shrink-0" data-on={audio.playing}>
      <button
        type="button"
        disabled={!src}
        onClick={audio.toggle}
        aria-label={audio.playing ? t.record.pause : t.note.play}
        className="relative grid size-11 place-items-center rounded-full bg-brand text-on-brand disabled:opacity-50"
      >
        {audio.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </button>
      </span>
      {src ? (
        <>
          <span className="tabular-nums">{fmtTime(second)}</span>
          <input
            type="range"
            min={0}
            max={durationSec}
            step={1}
            value={Math.min(second, durationSec)}
            onChange={(e) => audio.seek(Number(e.target.value))}
            aria-label={t.note.position}
            aria-valuetext={fmtTime(second)}
            className="h-11 min-w-0 flex-1 accent-brand"
          />
          <span className="tabular-nums">{fmtTime(durationSec)}</span>
          <button type="button" onClick={audio.nextRate} aria-label={t.note.speed} className="min-h-11 min-w-11 shrink-0 font-semibold tabular-nums">
            {audio.rate.toFixed(1)}x
          </button>
        </>
      ) : (
        <>
          <span>{t.note.noAudio}</span>
          <span className="ml-auto tabular-nums">{fmtTime(durationSec)}</span>
        </>
      )}
      </div>
      )}
      {src && hydrated && volumeSupported() && (
        <div className="flex items-center justify-end gap-1">
          <button type="button" className="grid size-9 place-items-center" aria-label={audio.volume ? t.note.mute : t.note.unmute} onClick={() => audio.changeVolume(audio.volume ? 0 : 1)}>
            <VolumeIcon className="size-4" />
          </button>
          <input type="range" min={0} max={1} step={0.05} value={audio.volume} onChange={(e) => audio.changeVolume(Number(e.target.value))} aria-label={t.note.volume} className="h-9 w-32 accent-brand" />
        </div>
      )}
    </div>
  );
}
