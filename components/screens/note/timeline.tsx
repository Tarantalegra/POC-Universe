"use client";
// «Хід розмови»: пункти по порядку, час перемотує запис.
import { useState } from "react";
import { cn } from "cn";
import { btn, card } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { fmtTime } from "@/lib/format";
import { conversation } from "@/lib/notes";
import { Failure, postJson, type NotesResult } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";
import { keepTasks, localDate } from "@/lib/tasks";
import type { Note } from "@/lib/types";

export function Timeline({ note, onSeek }: { note: Note; onSeek?: (sec: number) => void }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const items = note.notes.timeline ?? [];

  // Для нотаток, зроблених до появи цієї вкладки.
  const build = async () => {
    setBusy(true);
    try {
      const style = note.style ?? note.template;
      const language = note.notesLanguage ?? note.language;
      const out = await postJson<NotesResult>("/api/notes", { ...conversation(note, s, t), style, language, recordedOn: localDate(Date.parse(note.createdAt)) });
      // Той самий запит дає й повний підсумок - зберігаємо все, а назву та свій блок лишаємо.
      setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, notes: keepTasks(n, { ...out.notes, custom: n.notes.custom }, cur.doneTasks) } : n)) }));
      toast(t.note.updated);
    } catch (e) {
      toast(e instanceof Failure && e.code === "rate" ? t.processing.errors.rate : t.note.timelineFailed);
    } finally {
      setBusy(false);
    }
  };

  if (!items.length)
    return (
      <div className="grid gap-3">
        <p className="text-sm text-mute">{t.note.timelineEmpty}</p>
        {!note.isExample && (
          <button type="button" disabled={busy} className={cn(btn.primary, "disabled:opacity-60")} onClick={build}>
            {busy ? t.note.timelineBuilding : t.note.timelineBuild}
          </button>
        )}
      </div>
    );

  return (
    <ol className="grid gap-2">
      {items.map((item, i) => (
        <li key={i} className={cn(card, "flex gap-3 px-3 py-3")}>
          <button
            type="button"
            disabled={!onSeek}
            onClick={() => onSeek?.(item.at)}
            aria-label={`${t.note.play} ${fmtTime(item.at)}`}
            className="h-fit shrink-0 rounded-full bg-brand-dim px-2 py-1 text-xs font-bold tabular-nums text-brand enabled:underline"
          >
            {fmtTime(item.at)}
          </button>
          <div>
            <b className="block text-[15px] font-semibold leading-snug">{item.title}</b>
            {item.detail && <p className="mt-0.5 text-sm text-mute">{item.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
