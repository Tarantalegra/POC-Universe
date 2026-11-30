"use client";
// «Хід розмови»: пункти по порядку, час перемотує запис.
import { useState } from "react";
import { useAudioTime, type Audio } from "./player";
import { cn } from "cn";
import { btn, card } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { fmtTime } from "@/lib/format";
import { conversation } from "@/lib/notes";
import { postJson, type NotesResult, limitMessage } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";
import { keepTasks, localDate } from "@/lib/tasks";
import type { Note } from "@/lib/types";

export function Timeline({ note, audio, onSeek }: { note: Note; audio: Audio; onSeek?: (sec: number) => void }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const items = note.notes.timeline ?? [];
  // Пункт, який зараз звучить.
  const now = useAudioTime(audio, (sec) => (audio.playing || sec > 0 ? items.findLastIndex((x) => x.at <= sec + 0.05) : -1));

  // Для нотаток, зроблених до появи цієї вкладки.
  const build = async () => {
    setBusy(true);
    try {
      const style = note.style ?? note.template;
      const language = note.notesLanguage ?? note.language;
      const out = await postJson<NotesResult>("/api/notes", { ...conversation(note, s), style, language, recordedOn: localDate(Date.parse(note.createdAt)) });
      // Той самий запит дає й повний підсумок - зберігаємо все, а назву та свій блок лишаємо.
      setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, speakers: n.speakers.map((sp) => ({ ...sp, name: sp.name || (out.speakers?.[sp.id] ?? "") })), notes: keepTasks(n, { ...out.notes, custom: n.notes.custom }, cur.doneTasks) } : n)) }));
      toast(t.note.updated);
    } catch (e) {
      toast(limitMessage(e, t.processing.errors) ?? t.note.timelineFailed);
    } finally {
      setBusy(false);
    }
  };

  if (!items.length)
    return (
      <div className="panel grid gap-3 p-3.5">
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
        <li key={i} aria-current={i === now ? "true" : undefined} className={cn(card, "flex gap-3 px-3 py-3 transition-colors", i === now && "border-brand bg-brand-dim")}>
          <button
            type="button"
            disabled={!onSeek}
            onClick={() => onSeek?.(item.at)}
            aria-label={`${t.note.play} ${fmtTime(item.at)}`}
            className="relative h-fit shrink-0 after:absolute after:-inset-x-1.5 after:-inset-y-2.5 rounded-full bg-brand-dim px-2 py-1 text-xs font-bold tabular-nums text-brand enabled:underline"
          >
            {fmtTime(item.at)}
          </button>
          <div>
            <b className="block text-[1.0625rem] font-semibold leading-snug">{item.title}</b>
            {item.detail && <p className="mt-0.5 text-base text-mute">{item.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
