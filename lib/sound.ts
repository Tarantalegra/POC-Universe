"use client";
// М'який звук краплі, синтезований у браузері: без файлів і завантажень.
import { getState } from "./store";

type AudioSession = { type: string };
const session = () => (navigator as Navigator & { audioSession?: AudioSession }).audioSession;
const playing = () => [...document.querySelectorAll("audio")].some((a) => !a.paused);

let context: AudioContext | null = null;
let last = 0;

function open() {
  context ??= new AudioContext();
  if (context.state !== "running") context.resume().catch(() => {});
  return context;
}

// iPhone дозволяє звук лише після дотику: готуємо його на першому ж.
export function unlockSound() {
  const unlock = () => {
    if (!getState().sounds) return;
    try {
      open();
    } catch {}
  };
  document.addEventListener("pointerup", unlock, { passive: true });
  return () => document.removeEventListener("pointerup", unlock);
}

export function drop() {
  if (!getState().sounds || Date.now() - last < 250) return;
  last = Date.now();
  try {
    const ctx = open();
    // «ambient»: у беззвучному режимі iPhone мовчить і чужу музику не зупиняє.
    // Поки грає запис нотатки, режим не чіпаємо, щоб не перервати відтворення.
    const audio = session();
    if (audio && !playing()) {
      audio.type = "ambient";
      // Мікрофону потрібен звичайний режим, тому одразу повертаємо його.
      setTimeout(() => (audio.type = "auto"), 400);
    }
    const start = ctx.currentTime + 0.01;
    const tone = ctx.createOscillator();
    const volume = ctx.createGain();
    // Висота швидко йде вгору, гучність гасне - так «крапає».
    tone.frequency.setValueAtTime(520, start);
    tone.frequency.exponentialRampToValueAtTime(1180, start + 0.09);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.12, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
    tone.connect(volume).connect(ctx.destination);
    tone.start(start);
    tone.stop(start + 0.22);
  } catch {
    // немає Web Audio - просто тихо
  }
}
