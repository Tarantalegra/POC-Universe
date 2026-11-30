// Що надсилаємо в Telegram: заголовки позначені «# », їх бот робить жирними з жовтим квадратиком.
import type { Dictionary } from "@/i18n/en";
import { capitalize, fmtTime } from "./format";
import { resolveSpeaker, speakerName } from "./notes";
import type { State } from "./store";
import type { Note } from "./types";

export const shareKinds = ["recap", "transcript", "tasks", "timeline"] as const;
export type ShareKind = (typeof shareKinds)[number];

const list = (items: string[]) => items.map((x) => `• ${x}`).join("\n");
const section = (title: string, body: string) => (body ? `# ${title}\n${body}` : "");

export function shareText(kind: ShareKind, note: Note, s: State, t: Dictionary): string {
  const n = note.notes;
  const body: Record<ShareKind, () => string[]> = {
    recap: () => [
      n.custom?.replace(/^#{1,6} /gm, "") ?? "",
      section(t.note.overview, n.overview),
      section(t.note.keyPoints, list(n.keyPoints ?? [])),
      section(t.note.decisions, list(n.decisions)),
      section(t.note.openQuestions, list(n.openQuestions)),
    ],
    tasks: () => [section(t.note.tasks, list(n.actionItems.filter((a) => !a.removed).map((a) => [a.task, capitalize(a.owner), a.due || a.dueDate].filter(Boolean).join(" - "))))],
    timeline: () => [section(t.note.timeline, (n.timeline ?? []).map((m) => `**${fmtTime(m.at)} ${m.title}**${m.detail ? `\n${m.detail}` : ""}`).join("\n\n"))],
    transcript: () => [section(t.note.transcript, note.transcript.map((l) => `**${speakerName(note, resolveSpeaker(note, l.speaker, s), s, t)}** ${fmtTime(l.start)}\n${l.text}`).join("\n\n"))],
  };
  const parts = body[kind]().filter(Boolean);
  return parts.length ? [`# ${note.title}`, ...parts].join("\n\n") : "";
}
