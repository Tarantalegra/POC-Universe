// Спільний добовий лічильник сайту. Живе в пам'яті функції й зрідка зберігається в приватний Blob,
// щоб переживати холодний старт. Це стримування: паралельні копії функції можуть трохи перебрати.
import { get, put } from "@vercel/blob";
import { daily } from "@/config";

type Usage = { day: string; sec: number; gemini: number; saves: number; ids: string[] };

const REREAD_MS = 10 * 60_000;
const UNSAVED_REQUESTS = 10;

let usage: Usage | null = null;
let readAt = 0;
let unsaved = 0;

const stored = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const path = (day: string) => `usage/${day}.json`;

async function load(): Promise<Usage> {
  const day = new Date().toISOString().slice(0, 10);
  if (usage?.day !== day) {
    usage = { day, sec: 0, gemini: 0, saves: 0, ids: [] };
    readAt = 0;
    unsaved = 0;
  }
  if (!stored() || Date.now() - readAt < REREAD_MS) return usage;
  readAt = Date.now();
  try {
    const file = await get(path(day), { access: "private", useCache: false });
    if (file?.stream) {
      const saved = (await new Response(file.stream).json()) as Usage;
      // Беремо більше з двох: інша копія функції могла нарахувати своє.
      usage = { day, sec: Math.max(usage.sec, saved.sec || 0), gemini: Math.max(usage.gemini, saved.gemini || 0), saves: Math.max(usage.saves, saved.saves || 0), ids: [...new Set([...usage.ids, ...(saved.ids ?? [])])].slice(-200) };
    }
  } catch {
    // файлу за сьогодні ще немає
  }
  return usage;
}

async function save(u: Usage) {
  if (!stored() || u.saves >= daily.savesPerDay) return;
  u.saves++;
  unsaved = 0;
  await put(path(u.day), JSON.stringify(u), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true }).catch(() => console.error("usage save failed"));
}

const limit = (env: string | undefined, fallback: number) => (env !== undefined && env !== "" && Number.isFinite(Number(env)) ? Number(env) : fallback);

export const canTranscribe = async () => (await load()).sec < limit(process.env.DAILY_TRANSCRIBE_SEC, daily.transcribeSec);

// Тривалість рахуємо один раз на розшифровку.
export async function countTranscript(id: string, seconds: number) {
  const u = await load();
  if (u.ids.includes(id)) return;
  u.ids = [...u.ids, id].slice(-200);
  u.sec += seconds;
  await save(u);
}

// Бере один запит до моделі; false - добову межу вичерпано.
export async function takeModelRequest() {
  const u = await load();
  if (u.gemini >= limit(process.env.DAILY_GEMINI_REQUESTS, daily.geminiRequests)) return false;
  u.gemini++;
  if (++unsaved >= UNSAVED_REQUESTS) await save(u);
  return true;
}
