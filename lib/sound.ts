"use client";
// Звук двох крапель із файлу public/drop.mp3.
import { getState } from "./store";

type AudioSession = { type: string };
const session = () => (navigator as Navigator & { audioSession?: AudioSession }).audioSession;
const playing = () => [...document.querySelectorAll("audio")].some((a) => !a.paused);

// У файлі тиша на початку й наприкінці: граємо лише середину.
const FROM = 0.15;
const LENGTH = 0.4;
const GAIN = 0.7; // ледь чутно, фоном

let context: AudioContext | null = null;
let buffer: Promise<AudioBuffer | null> | null = null;
let last = 0;

function open() {
  context ??= new AudioContext();
  if (context.state !== "running") context.resume().catch(() => {});
  return context;
}

// Файл читаємо один раз; якщо не вийшло, наступного разу пробуємо знову.
function load() {
  buffer ??= fetch("/drop.mp3")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error())))
    .then((data) => open().decodeAudioData(data))
    .catch(() => (buffer = null));
  return buffer;
}

// iPhone дозволяє звук лише після дотику: готуємо його на першому ж.
export function unlockSound() {
  const unlock = () => {
    if (!getState().sounds) return;
    try {
      open();
      load();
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
      setTimeout(() => (audio.type = "auto"), 600);
    }
    load().then((sound) => {
      if (!sound) return;
      const source = ctx.createBufferSource();
      const volume = ctx.createGain();
      source.buffer = sound;
      volume.gain.value = GAIN;
      source.connect(volume).connect(ctx.destination);
      source.start(0, FROM, LENGTH);
    });
  } catch {
    // немає Web Audio - просто тихо
  }
}
