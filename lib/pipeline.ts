"use client";
// Шлях запису: завантаження → розшифровка → нотатка. Кожен крок зберігається,
// тому після перезавантаження чи обриву мережі обробка продовжується, а не починається спочатку.
import { uploadPresigned } from "@vercel/blob/client";
import { guard } from "@/config";
import { deleteAudio, readAudio } from "./idb";
import { charge } from "./limits";
import { getState, setState, type Job } from "./store";
import { localDate } from "./tasks";
import type { Line, Note } from "./types";

export type PipelineError = "rate" | "too_big" | "bad_format" | "no_speech" | "server" | "config" | "offline" | "no_audio" | "upload" | "bad_request" | "forbidden" | "busy";

export class Failure extends Error {
  constructor(public code: PipelineError) {
    super(code);
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Failure("offline");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Failure((data?.error as PipelineError) ?? (res.status === 413 ? "too_big" : "server"));
  return data as T;
}

// Повідомлення про межу чи перевантаження; для решти помилок кожне місце має свій текст.
export const limitMessage = (e: unknown, errors: { rate: string; busy: string }) => (e instanceof Failure && (e.code === "rate" || e.code === "busy") ? errors[e.code] : undefined);

export const postJson = <T,>(url: string, body: unknown) => api<T>(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

// speakers - імена, які модель знайшла в контексті чи розмові: «A» -> «Анна».
export type NotesResult = { title: string; emoji: string; notes: Note["notes"]; suggestions: string[]; speakers?: Record<string, string> };

function patchJob(id: string, patch: Partial<Job>) {
  setState((s) => (s.job?.id === id ? { job: { ...s.job, ...patch } } : {}));
}

async function send(job: Job): Promise<string> {
  const audio = await readAudio(job.id, job.mime);
  if (!audio.size) throw new Failure("no_audio");
  if (audio.size > guard.maxFileBytes) throw new Failure("too_big");
  if (audio.size <= guard.maxDirectBytes) {
    const form = new FormData();
    form.set("file", audio, job.fileName || "recording");
    form.set("language", job.language);
    form.set("context", job.context);
    form.set("terms", JSON.stringify(getState().terms));
    form.set("maxSec", String(job.capSec ?? 0));
    return (await api<{ id: string }>("/api/transcribe", { method: "POST", body: form })).id;
  }
  let pathname: string;
  try {
    const extension = job.fileName?.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const blob = await uploadPresigned(`uploads/${job.id}.${extension}`, audio, {
      access: "private",
      handleUploadUrl: "/api/upload",
      contentType: job.mime || "audio/mpeg",
    });
    pathname = blob.pathname;
  } catch {
    throw new Failure(navigator.onLine ? "upload" : "offline");
  }
  return (await postJson<{ id: string }>("/api/transcribe", { pathname, language: job.language, context: job.context, terms: getState().terms, maxSec: job.capSec ?? 0 })).id;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function transcribe(id: string): Promise<{ lines: Line[]; durationSec: number; language: string }> {
  let misses = 0;
  // До 30 хв очікування: спершу кожні 3 с, після 5 хв - кожні 6 с.
  for (let i = 0; i < 350; i++) {
    try {
      const r = await api<{ status: string; lines: Line[]; durationSec: number; language: string }>(`/api/transcribe/${id}`);
      if (r.status === "done") return r;
      misses = 0;
    } catch (e) {
      // короткий обрив мережі не ламає обробку
      if (!(e instanceof Failure) || (e.code !== "offline" && e.code !== "server" && e.code !== "busy") || ++misses > 5) throw e;
    }
    await wait(i < 100 ? 3000 : 6000);
  }
  throw new Failure("server");
}

async function process_(jobId: string): Promise<string> {
  const current = () => {
    const job = getState().job;
    if (job?.id !== jobId) throw new Failure("no_audio");
    return job;
  };
  patchJob(jobId, { status: "processing", error: undefined });

  if (!current().lines) {
    if (!current().transcriptId) {
      patchJob(jobId, { step: 0 });
      const transcriptId = await send(current());
      patchJob(jobId, { transcriptId });
    }
    patchJob(jobId, { step: 1 });
    const transcriptId = current().transcriptId!;
    let result;
    try {
      result = await transcribe(transcriptId);
    } catch (e) {
      // Якщо розшифровку вже видалено або вона впала, наступна спроба почне із завантаження.
      if (e instanceof Failure && e.code !== "offline" && e.code !== "busy") patchJob(jobId, { transcriptId: undefined });
      throw e;
    }
    const { capSec, fullSec, source } = current();
    const cap = Math.min(capSec ?? Infinity, guard.maxAudioMin * 60);
    const used = Math.min(result.durationSec, cap);
    // Мовчки не обрізаємо: якщо оброблено не все, нотатка скаже про це.
    const total = Math.max(fullSec ?? 0, result.durationSec);
    const cut = total > cap + 3 ? total : source === "file" && !fullSec && result.durationSec >= cap - 3 ? 0 : undefined;
    // Репліки й списання хвилин зберігаємо разом, щоб повторна спроба не списала двічі.
    setState((s) =>
      s.job?.id === jobId ? { ...charge(s, used, s.job.createdAt), job: { ...s.job, step: 2, lines: result.lines, durationSec: used, cutFrom: cut, detected: result.language } } : {},
    );
    // Репліки збережено - прибираємо аудіо й розшифровку з сервісу. Копія лишається на пристрої.
    api(`/api/transcribe/${transcriptId}`, { method: "DELETE" }).catch(() => {});
  }

  patchJob(jobId, { step: 3 });
  const job = current();
  // Мова запису - та, що обрав користувач; підсумок завжди мовою застосунку, хоч би що почула розшифровка.
  const language = job.language === "auto" ? job.detected || getState().lang : job.language;
  const notesLanguage = getState().lang;
  const out = await postJson<NotesResult>("/api/notes", { lines: job.lines, context: job.context, style: job.template, language: notesLanguage, recordedOn: localDate(job.createdAt) });
  const speakers = [...new Set(job.lines!.map((l) => l.speaker))].sort().map((id) => ({ id, name: out.speakers?.[id] ?? "" }));
  const note: Note = {
    id: job.id,
    title: out.title,
    emoji: out.emoji,
    createdAt: new Date(job.createdAt).toISOString(),
    durationSec: job.durationSec,
    language,
    context: job.context,
    template: job.template,
    audioType: job.mime,
    cutFrom: job.cutFrom,
    style: job.template,
    notesLanguage,
    speakers,
    transcript: job.lines!,
    notes: out.notes,
    chat: [],
    suggestions: out.suggestions.map((question) => ({ question })),
  };
  // Повторна обробка дає новий список завдань: старі позначки до нього не пасують.
  setState((s) => ({ notes: [note, ...s.notes.filter((n) => n.id !== note.id)], doneTasks: s.doneTasks.filter((k) => !k.startsWith(`${note.id}:`)), job: s.job?.id === jobId ? null : s.job }));
  return note.id;
}

let running: { id: string; promise: Promise<string> } | null = null;

// Один запуск на запис, навіть якщо екран відкрили двічі.
export function processJob(jobId: string): Promise<string> {
  if (running?.id === jobId) return running.promise;
  const promise = process_(jobId)
    .catch((e) => {
      const code: PipelineError = e instanceof Failure ? e.code : "server";
      patchJob(jobId, { status: "error", error: code });
      throw new Failure(code);
    })
    .finally(() => {
      running = null;
    });
  running = { id: jobId, promise };
  return promise;
}

// «Обробити повністю»: той самий запис із копії на пристрої, без обмеження лімітом.
export function reprocess(note: Note) {
  if (getState().job || !note.audioType) return false;
  const type = note.audioType;
  const extension = type.includes("amr") ? "amr" : type.includes("mp4") ? "m4a" : type.includes("webm") ? "webm" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "mp3";
  setState({
    job: {
      id: note.id, source: "file", status: "ready", createdAt: Date.parse(note.createdAt), durationSec: note.cutFrom ?? 0, fullSec: note.cutFrom ?? 0,
      mime: type, fileName: `recording.${extension}`, context: note.context, template: note.template, language: note.language === "uk" || note.language === "en" ? note.language : getState().lang, reprocess: true,
    },
  });
  return true;
}

export function discardJob() {
  const job = getState().job;
  if (!job) return;
  if (job.transcriptId) api(`/api/transcribe/${job.transcriptId}`, { method: "DELETE" }).catch(() => {});
  if (!job.reprocess) deleteAudio(job.id).catch(() => {});
  // Якщо аудіо вже пішло в обробку, хвилини витрачено.
  setState((s) => ({ job: null, ...(job.transcriptId && !job.lines ? charge(s, Math.min(job.durationSec, job.capSec ?? job.durationSec), job.createdAt) : {}) }));
}
