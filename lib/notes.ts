import demo from "@/data/demo-ami.json";
import type { Dictionary } from "@/i18n/en";
import { capitalize, fmtTime, tpl } from "./format";
import type { State } from "./store";
import type { Note } from "./types";

export const exampleNote = demo as unknown as Note;
export const allNotes = (s: State): Note[] => [...s.notes, exampleNote];
export const findNote = (id: string, s: State) => allNotes(s).find((n) => n.id === id);

// Спікер після об'єднань.
export function resolveSpeaker(note: Note, id: string, s: State): string {
  let cur = id;
  for (let i = 0; i < note.speakers.length; i++) {
    const next = s.speakerMerges[`${note.id}:${cur}`];
    if (!next) break;
    cur = next;
  }
  return cur;
}

export const activeSpeakers = (note: Note, s: State) => note.speakers.filter((sp) => !s.speakerMerges[`${note.id}:${sp.id}`]);

export function speakerName(note: Note, id: string, s: State, t: Dictionary): string {
  const own = s.speakerNames[`${note.id}:${id}`] || note.speakers.find((sp) => sp.id === id)?.name;
  return own || tpl(t.note.speaker, { id });
}

export const speakerLines = (note: Note, id: string, s: State) => note.transcript.filter((l) => resolveSpeaker(note, l.speaker, s) === id);

export const taskKey = (noteId: string, i: number) => `${noteId}:${i}`;

// Завдання з прикладу рахуємо, лише доки немає власних нотаток.
export const taskNotes = (s: State): Note[] => (s.notes.length ? s.notes : [viewNote(exampleNote, s)]);

// Приклад показуємо в обраному стилі; відповіді заготовлені, без запитів.
export function viewNote(note: Note, s: State): Note {
  const variant = note.isExample ? note.variants?.[s.exampleStyle] : undefined;
  if (!variant) return note;
  const [style, language] = s.exampleStyle.split(":");
  return { ...note, ...(language === "uk" ? note.askUk : undefined), title: variant.title, notes: variant.notes, style: style as Note["style"], notesLanguage: language };
}

export const openTaskCount = (s: State) =>
  taskNotes(s).reduce((sum, n) => sum + n.notes.actionItems.filter((_, i) => !s.doneTasks.includes(taskKey(n.id, i))).length, 0);

// Розмова для запитів до моделі: з об'єднаними спікерами та іменами, які дала людина.
export const conversation = (note: Note, s: State, t: Dictionary) => ({
  lines: note.transcript.map((l) => ({ ...l, speaker: resolveSpeaker(note, l.speaker, s) })),
  names: Object.fromEntries(note.speakers.map((sp) => [sp.id, speakerName(note, sp.id, s, t)])),
  context: note.context,
});

export function transcriptText(note: Note, s: State, t: Dictionary): string {
  return note.transcript
    .map((l) => `[${fmtTime(l.start)}] ${speakerName(note, resolveSpeaker(note, l.speaker, s), s, t)}: ${l.text}`)
    .join("\n");
}

export function summaryMarkdown(note: Note, t: Dictionary): string {
  const list = (a: string[]) => a.map((x) => `- ${x}`).join("\n");
  const parts = [`# ${note.title}`, `## ${t.note.overview}\n${note.notes.overview}`];
  if (note.notes.custom) parts.splice(1, 0, note.notes.custom);
  if (note.notes.keyPoints?.length) parts.push(`## ${t.note.keyPoints}\n${list(note.notes.keyPoints)}`);
  if (note.notes.decisions.length) parts.push(`## ${t.note.decisions}\n${list(note.notes.decisions)}`);
  if (note.notes.actionItems.length)
    parts.push(`## ${t.note.tasks}\n${list(note.notes.actionItems.map((a) => [a.task, capitalize(a.owner), a.due].filter(Boolean).join(" - ")))}`);
  if (note.notes.timeline?.length) parts.push(`## ${t.note.timeline}\n${list(note.notes.timeline.map((m) => `${fmtTime(m.at)} ${m.title}${m.detail ? ` - ${m.detail}` : ""}`))}`);
  if (note.notes.openQuestions.length) parts.push(`## ${t.note.openQuestions}\n${list(note.notes.openQuestions)}`);
  if (note.attribution) parts.push(`_${note.attribution}_`);
  return parts.join("\n\n");
}
