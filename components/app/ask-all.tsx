"use client";
// Питання по всіх нотатках: відповідь і посилання на нотатки, з яких вона.
import { NoteIcon } from "./note-icon";
import { useState } from "react";
import Link from "next/link";
import { AskSheet, type Message } from "@/components/screens/note/sheets";
import { resolveSpeaker, speakerName, summaryMarkdown, taskNotes } from "@/lib/notes";
import { postJson, limitMessage } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";
import { localDate } from "@/lib/tasks";
import type { Suggestion } from "@/lib/types";
import { useT } from "./providers";

// Скільки знаків розшифровок надсилаємо щонайбільше; підсумки йдуть усі.
const BUDGET = 200_000;

export function AskAll({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const [busy, setBusy] = useState(false);

  const ask = async ({ question }: Suggestion) => {
    if (busy) return;
    const history = s.allChat.slice(-8);
    setState((cur) => ({ allChat: [...cur.allChat, { role: "user" as const, text: question }].slice(-30) }));
    setBusy(true);
    const notes = taskNotes(s).slice(0, 100);
    let left = BUDGET;
    const payload = notes.map((note) => {
      const transcript = note.transcript.map((l) => `${speakerName(note, resolveSpeaker(note, l.speaker, s), s, t)}: ${l.text}`).join("\n");
      const fits = transcript.length <= left;
      if (fits) left -= transcript.length;
      return { title: note.title, date: localDate(Date.parse(note.createdAt)), summary: summaryMarkdown(note, t).slice(0, 6000), transcript: fits ? transcript : "" };
    });
    let answer: { text: string; sources?: string[] };
    try {
      const out = await postJson<{ answer: string }>("/api/ask-all", { notes: payload, history, question });
      const marks = [...out.answer.matchAll(/\[#[\d\s,#]+\]/g)].flatMap((m) => m[0].match(/\d+/g) ?? []);
      answer = { text: out.answer, sources: [...new Set(marks.map((n) => notes[Number(n) - 1]?.id).filter(Boolean))] };
    } catch (e) {
      answer = { text: limitMessage(e, t.processing.errors) ?? t.ask.error };
    }
    setState((cur) => ({ allChat: [...cur.allChat, { role: "assistant" as const, ...answer }].slice(-30) }));
    setBusy(false);
  };

  const sources = (m: Message & { sources?: string[] }) => {
    const found = (m.sources ?? []).map((id) => taskNotes(s).find((n) => n.id === id)).filter((n) => n !== undefined);
    return found.length ? (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {found.map((n) => (
          <Link key={n.id} href={`/notes/${n.id}`} className="rounded-full bg-brand-dim px-2.5 py-1 text-xs font-semibold text-brand-soft">
            <NoteIcon type={n.template} className="size-5" /> {n.title}
          </Link>
        ))}
      </div>
    ) : null;
  };

  return <AskSheet title={t.ask.allTitle} open={open} onClose={onClose} messages={s.allChat} busy={busy} onAsk={ask} extra={sources} suggestions={t.ask.allSuggestions.map((question) => ({ question }))} />;
}
