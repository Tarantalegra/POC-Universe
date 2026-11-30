// AssemblyAI: завантаження аудіо, розшифровка зі спікерами, видалення.
import { guard, models } from "@/config";

const API = "https://api.assemblyai.com/v2";

function key() {
  const value = process.env.ASSEMBLYAI_API_KEY;
  if (!value) throw new Error("config");
  return value;
}

async function call(path: string, init: RequestInit & { duplex?: "half" } = {}) {
  const res = await fetch(API + path, { ...init, headers: { authorization: key(), ...init.headers }, cache: "no-store" });
  if (!res.ok) {
    console.error("assemblyai", path.split("/")[1], res.status);
    // Закінчились кредити, забагато запитів або сервіс лежить - «спробуй пізніше».
    const message = await res.text().catch(() => "");
    if (res.status === 402 || res.status === 429 || res.status >= 500 || /balance|credit|payment/i.test(message)) throw new Error("busy");
    throw new Error(res.status === 400 ? "bad_request" : "server");
  }
  return res.json();
}

export async function uploadAudio(body: ArrayBuffer | ReadableStream<Uint8Array>): Promise<string> {
  const data = await call("/upload", { method: "POST", body, duplex: "half", headers: { "content-type": "application/octet-stream" } });
  return data.upload_url;
}

// Імена й терміни з контексту людини: слова з великої літери, латиниця серед кирилиці, фрази в лапках.
export function keyterms(context: string): string[] {
  const quoted = [...context.matchAll(/[«"“]([^»"”]{2,60})[»"”]/g)].map((m) => m[1]);
  const named = context.match(/(?:\p{Lu}[\p{L}\p{N}'’-]+)(?:\s+(?:\p{Lu}[\p{L}\p{N}'’-]*|\p{N}+))*/gu) ?? [];
  const skip = /^(Topic|Participants|Names|Terms|Example|Тема|Учасники|Імена|Терміни|The|And|For|With)$/i;
  return [...new Set([...quoted, ...named].map((s) => s.trim()))]
    .filter((s) => s.length > 1 && !skip.test(s) && s.split(/\s+/).length <= 6)
    .slice(0, 100);
}

export async function startTranscript(audioUrl: string, language: string, context: string, maxSec: number, own: string[] = []): Promise<string> {
  // Обробляємо не довше, ніж дозволяє ліміт людини і загальна межа демо.
  const cap = Math.min(guard.maxAudioMin * 60, maxSec > 0 ? Math.ceil(maxSec) : Infinity);
  // Спершу словник людини, потім імена з контексту.
  const terms = [...new Set([...own, ...keyterms(context)])].slice(0, 100);
  const data = await call("/transcript", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      audio_url: audioUrl,
      speech_models: models.stt,
      speaker_labels: true,
      audio_end_at: cap * 1000,
      ...(language === "en" || language === "uk" ? { language_code: language } : { language_detection: true }),
      ...(terms.length ? { keyterms_prompt: terms } : {}),
    }),
  });
  return data.id;
}

export type Transcript = {
  status: "queued" | "processing" | "completed" | "error";
  error?: string;
  language_code?: string;
  audio_duration?: number;
  utterances?: { speaker: string; start: number; end: number; text: string; words?: { start: number }[] }[] | null;
};

export const getTranscript = (id: string): Promise<Transcript> => call(`/transcript/${encodeURIComponent(id)}`);

// Видаляє і розшифровку, і завантажене аудіо.
export const deleteTranscript = (id: string) => call(`/transcript/${encodeURIComponent(id)}`, { method: "DELETE" });
