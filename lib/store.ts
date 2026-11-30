"use client";
// Стан у браузері (localStorage). Вхід і база - пізніший етап.
import { useSyncExternalStore } from "react";
import { templates, type ChatMessage, type Line, type Note, type OwnTask, type Template } from "./types";

// Запис, який ще не став нотаткою.
export type Job = {
  id: string;
  source: "record" | "file";
  status: "recording" | "ready" | "processing" | "error";
  createdAt: number;
  durationSec: number;
  mime: string;
  fileName?: string;
  context: string;
  template: Template;
  language: "auto" | "en" | "uk";
  step?: number;
  transcriptId?: string;
  lines?: Line[];
  detected?: string;
  error?: string;
  capSec?: number; // скільки секунд можна обробити за лімітом
  overLimit?: boolean; // файл довший за залишок: чекає на рішення людини
  fullSec?: number; // тривалість файлу за метаданими (0 - невідома)
  cutFrom?: number;
  reprocess?: boolean; // повторна обробка наявної нотатки: аудіо не видаляти
};

export type State = {
  lang: "en" | "uk";
  langPicked: boolean; // мову обрано на першому екрані чи в профілі
  sounds: boolean; // звук краплі
  sourceAsked: boolean; // «звідки ти про нас знаєш» уже показували
  consent: boolean;
  quizDone: boolean;
  source: string;
  context: string;
  template: Template;
  recLang: "auto" | "en" | "uk";
  profile: { name: string; avatar: string }; // avatar - маленька картинка data:, лише в цьому браузері
  terms: string[]; // словник для кожного запису
  firstEverAt: number | null;
  dayFirstAt: number | null;
  usedSec: number;
  doneTasks: string[];
  ownTasks: OwnTask[]; // завдання, які людина додала сама
  telegram: { chat: number; sig: string; name: string } | null; // підключений чат
  telegramCode: string; // код, з яким людина пішла в Telegram
  allChat: (ChatMessage & { sources?: string[] })[]; // «Спитати» по всіх нотатках; sources - id нотаток
  speakerNames: Record<string, string>; // "noteId:speakerId" -> ім'я
  speakerMerges: Record<string, string>; // "noteId:speakerId" -> speakerId, у який об'єднано
  whoSkipped: string[]; // "noteId:speakerId"
  signInDismissed: boolean;
  notes: Note[]; // власні нотатки, нові зверху
  trash: { note: Note; index: number; until: number }[]; // видалені, доки діє «Скасувати»
  job: Job | null;
  exampleStyle: string; // «стиль:мова» прикладу
  demo: boolean; // ліміти й кнопки для відео: ?demo=1 до закриття вкладки, ?demo=0 вимикає
};

const KEY = "ltn_state_v1";
const initial: State = {
  lang: "en", langPicked: false, sounds: true, sourceAsked: false, consent: false, quizDone: false, source: "", context: "", template: "meeting", recLang: "auto",
  profile: { name: "", avatar: "" }, terms: [],
  firstEverAt: null, dayFirstAt: null, usedSec: 0, doneTasks: [], ownTasks: [], telegram: null, telegramCode: "", allChat: [], speakerNames: {}, speakerMerges: {},
  whoSkipped: [], signInDismissed: false, notes: [], trash: [], job: null, exampleStyle: "meeting:en", demo: false,
};

let state: State | null = null;
const listeners = new Set<() => void>();

function read(): State {
  if (state) return state;
  try {
    state = { ...initial, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    if (!templates.includes(state!.template)) state!.template = "meeting";
    // Демо-режим живе лише до закриття вкладки.
    state!.demo = sessionStorage.getItem("ltn_demo") === "1";
  } catch {
    state = { ...initial };
  }
  return state!;
}

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

export const getState = () => read();

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const prev = read();
  const next = { ...prev, ...(typeof patch === "function" ? patch(prev) : patch) };
  try {
    if (next.demo !== prev.demo) sessionStorage.setItem("ltn_demo", next.demo ? "1" : "0");
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // приватний режим: лишаємо лише в пам'яті
  }
  emit(next);
}

export function resetState() {
  const lang = read().lang;
  try {
    localStorage.removeItem(KEY);
  } catch {}
  emit({ ...initial });
  setState({ lang });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useStore(): State {
  return useSyncExternalStore(subscribe, read, () => initial);
}
