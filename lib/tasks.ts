// Завдання з нотаток і власні: один список, правки людини, строки.
import type { Dictionary } from "@/i18n/en";
import { capitalize, fmtDate, tpl } from "./format";
import { resolveSpeaker, speakerName, taskKey, taskNotes } from "./notes";
import { setState, type State } from "./store";
import type { ActionItem, Note } from "./types";

export type TaskRow = { key: string; item: ActionItem; done: boolean; note?: Note; index?: number; ownId?: string };

export const noteRows = (note: Note, s: State): TaskRow[] =>
  note.notes.actionItems
    .map((item, index) => ({ key: taskKey(note.id, index), item, note, index, done: s.doneTasks.includes(taskKey(note.id, index)) }))
    .filter((r) => !r.item.removed);

export const ownRows = (s: State): TaskRow[] => s.ownTasks.map((item) => ({ key: `own:${item.id}`, item, ownId: item.id, done: s.doneTasks.includes(`own:${item.id}`) }));

export const taskRows = (s: State): TaskRow[] => [...ownRows(s), ...taskNotes(s).flatMap((n) => noteRows(n, s))];

export const openTaskCount = (s: State) => taskRows(s).filter((r) => !r.done).length;

export const toggleTask = (key: string) => setState((s) => ({ doneTasks: s.doneTasks.includes(key) ? s.doneTasks.filter((k) => k !== key) : [...s.doneTasks, key] }));

// Дата за місцевим часом людини.
export function localDate(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const isOverdue = (row: TaskRow, today: string) => !row.done && Boolean(row.item.dueDate) && row.item.dueDate! < today;

export const dueLabel = (item: ActionItem, lang: "en" | "uk") => (item.dueDate ? fmtDate(`${item.dueDate}T12:00:00`, lang) : item.due);

// «Speaker B» показуємо ім'ям, яке дала людина.
export function ownerLabel(row: TaskRow, s: State, t: Dictionary) {
  const label = /^speaker (\w{1,3})$/i.exec(row.item.owner.trim());
  if (label && row.note) return speakerName(row.note, resolveSpeaker(row.note, label[1].toUpperCase(), s), s, t);
  return capitalize(row.item.owner);
}

// «Мої»: додані самою людиною, або відповідальний - її ім'я чи спікер, якого так назвали.
export function isMine(row: TaskRow, s: State, t: Dictionary) {
  if (row.ownId) return true;
  const name = s.profile.name.trim().toLowerCase();
  if (!name || !row.note) return false;
  const first = name.split(/\s+/)[0];
  const matches = (value: string) => {
    const v = value.trim().toLowerCase();
    return v === name || v.split(/[\s,/&]+/).includes(first);
  };
  if (matches(row.item.owner) || matches(ownerLabel(row, s, t))) return true;
  const owner = row.item.owner.trim().toLowerCase();
  const note = row.note;
  return note.speakers.some((sp) => {
    if (!matches(speakerName(note, resolveSpeaker(note, sp.id, s), s, t))) return false;
    return owner === tpl("speaker {id}", { id: sp.id }).toLowerCase() || (sp.name !== "" && owner === sp.name.toLowerCase());
  });
}

const patchNoteTask = (noteId: string, index: number, patch: Partial<ActionItem>) =>
  setState((s) => ({
    notes: s.notes.map((n) => (n.id === noteId ? { ...n, notes: { ...n.notes, actionItems: n.notes.actionItems.map((a, i) => (i === index ? { ...a, ...patch } : a)) } } : n)),
  }));

export function saveTask(row: TaskRow | null, value: { task: string; owner: string; dueDate: string }) {
  const dueDate = value.dueDate || undefined;
  if (!row) return setState((s) => ({ ownTasks: [{ id: crypto.randomUUID(), task: value.task, owner: value.owner, due: "", dueDate }, ...s.ownTasks] }));
  // Якщо дату змінили, старі слова про строк більше не показуємо.
  const patch = { task: value.task, owner: value.owner, dueDate, due: dueDate === row.item.dueDate ? row.item.due : "", edited: true };
  if (row.ownId) return setState((s) => ({ ownTasks: s.ownTasks.map((x) => (x.id === row.ownId ? { ...x, ...patch } : x)) }));
  patchNoteTask(row.note!.id, row.index!, patch);
}

// Повертає дію «Скасувати».
export function removeTask(row: TaskRow): () => void {
  if (!row.ownId) {
    patchNoteTask(row.note!.id, row.index!, { removed: true });
    return () => patchNoteTask(row.note!.id, row.index!, { removed: false });
  }
  const item = { ...row.item, id: row.ownId };
  setState((s) => ({ ownTasks: s.ownTasks.filter((x) => x.id !== row.ownId) }));
  return () => setState((s) => ({ ownTasks: [item, ...s.ownTasks] }));
}

// «Переписати» дає новий список завдань. Якщо людина вже щось відмітила чи змінила, лишаємо її список.
export function keepTasks(note: Note, next: Note["notes"], done: string[]): Note["notes"] {
  const touched = note.notes.actionItems.some((a, i) => a.edited || a.removed || done.includes(taskKey(note.id, i)));
  return touched ? { ...next, actionItems: note.notes.actionItems } : next;
}

// Перехід із «Завдань» до місця в записі, де завдання дали.
let focus: { noteId: string; at: number } | null = null;
export const setFocus = (noteId: string, at: number) => {
  focus = { noteId, at };
};
export const peekFocus = (noteId: string) => (focus?.noteId === noteId ? focus.at : undefined);
export const clearFocus = () => {
  focus = null;
};
