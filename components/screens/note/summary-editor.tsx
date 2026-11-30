"use client";
// Правка тексту підсумку: списки - по одному пункту в рядку.
import { useState } from "react";
import { btn, field } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { setState } from "@/lib/store";
import type { Note } from "@/lib/types";

const lines = (value: string) => value.split("\n").map((x) => x.trim()).filter(Boolean);

export function SummaryEditor({ note, onDone }: { note: Note; onDone: () => void }) {
  const t = useT();
  const toast = useToast();
  const [draft, setDraft] = useState(() => ({
    overview: note.notes.overview,
    keyPoints: (note.notes.keyPoints ?? []).join("\n"),
    decisions: note.notes.decisions.join("\n"),
    openQuestions: note.notes.openQuestions.join("\n"),
    ...(note.notes.custom === undefined ? {} : { custom: note.notes.custom }),
  }));
  const fields = (["custom", "overview", "keyPoints", "decisions", "openQuestions"] as const).filter((k) => draft[k] !== undefined);
  const label = { custom: t.style.own, overview: t.note.overview, keyPoints: t.note.keyPoints, decisions: t.note.decisions, openQuestions: t.note.openQuestions };
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setState((s) => ({
          notes: s.notes.map((n) =>
            n.id === note.id
              ? { ...n, notes: { ...n.notes, overview: draft.overview.trim(), keyPoints: lines(draft.keyPoints), decisions: lines(draft.decisions), openQuestions: lines(draft.openQuestions), ...(draft.custom === undefined ? {} : { custom: draft.custom.trim() }) } }
              : n,
          ),
        }));
        toast(t.note.updated);
        onDone();
      }}
    >
      <p className="text-xs text-mute">{t.note.editHint}</p>
      {fields.map((k) => (
        <label key={k} className="grid gap-1 text-base font-bold">
          {label[k]}
          <textarea aria-label={label[k]} className={`${field} field-sizing-content min-h-20 text-[15px] font-normal`} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
        </label>
      ))}
      <button type="submit" className={btn.primary}>{t.common.save}</button>
      <button type="button" className="py-1 text-sm text-mute underline" onClick={onDone}>{t.common.cancel}</button>
    </form>
  );
}
