"use client";
import { useState } from "react";
import Link from "next/link";
import { AudioLines, ListChecks, Mail, Play, Send, Share, Sparkles, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import { cn } from "cn";
import { btn, card, iconBtn, Screen, Tag, TopBar } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { TaskItem } from "@/components/app/task-item";
import { fmtDate, fmtTime, tpl } from "@/lib/format";
import { activeSpeakers, findNote } from "@/lib/notes";
import { setState, useStore } from "@/lib/store";
import type { Note } from "@/lib/types";
import { AskSheet, type Message, ShareSheet, StyleSheet } from "./sheets";
import { Transcript } from "./transcript";

type Tab = "summary" | "transcript" | "tasks";

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <>
      <h2 className="mt-3.5 mb-1.5 text-base font-bold">{title}</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-[15px]">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </>
  );
}

function NoteView({ note }: { note: Note }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("summary");
  const [sheet, setSheet] = useState<null | "ask" | "style" | "share">(null);
  const [messages, setMessages] = useState<Message[]>([]);

  const followUp = () => {
    if (note.followUp) {
      const { question, answer } = note.followUp;
      setMessages((m) => [...m, { role: "user", text: question }, { role: "assistant", text: answer }]);
    }
    setSheet("ask");
  };

  const actions = [
    { label: t.note.ask, Icon: Sparkles, run: () => setSheet("ask") },
    { label: t.note.style, Icon: AudioLines, run: () => setSheet("style") },
    {
      label: t.note.spk,
      Icon: Users,
      run: () => {
        setState((cur) => ({ whoSkipped: cur.whoSkipped.filter((k) => !k.startsWith(`${note.id}:`)) }));
        setTab("transcript");
      },
    },
    { label: t.note.followUp, Icon: Mail, run: followUp },
    { label: "Telegram", Icon: Send, run: () => toast(t.common.later), highlight: true },
  ];

  const player = (
    <div className="flex shrink-0 items-center gap-3 border-t border-line bg-card px-[18px] pt-2.5 pb-[calc(14px+env(safe-area-inset-bottom,0px))] text-[13px] text-mute">
      {note.audioUrl ? (
        <audio controls preload="metadata" src={note.audioUrl} className="w-full" />
      ) : (
        <>
          <button type="button" disabled aria-label={t.note.play} className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-on-brand opacity-50">
            <Play className="size-4" />
          </button>
          <span>{t.note.noAudio}</span>
          <span className="ml-auto tabular-nums">{fmtTime(note.durationSec)}</span>
        </>
      )}
    </div>
  );

  return (
    <Screen footer={player}>
      <TopBar
        back="/notes"
        right={
          <>
            {note.isExample && <Tag>{t.home.example}</Tag>}
            <button type="button" className={iconBtn} aria-label={t.share.title} onClick={() => setSheet("share")}>
              <Share className="size-5" />
            </button>
          </>
        }
      />
      <h1 className="mb-1.5 text-[25px] font-extrabold leading-tight tracking-tight">
        {note.emoji} {note.title}
      </h1>
      <p className="mb-2.5 text-[13px] text-mute">
        {fmtTime(note.durationSec)} · {fmtDate(note.createdAt, s.lang)} · <b className="text-brand">{tpl(t.note.speakers, { n: activeSpeakers(note, s).length })}</b> · {note.language}
      </p>
      {note.context && (
        <details className="mb-3 shrink-0 rounded-lg bg-brand-dim px-3 py-2 text-[13px] text-brand-soft">
          <summary className="cursor-pointer truncate">
            <b className="text-brand">{t.note.context}:</b> {note.context}
          </summary>
          <p className="mt-1">{note.context}</p>
        </details>
      )}
      <div className="mb-3 grid grid-cols-5 gap-1">
        {actions.map(({ label, Icon, run, highlight }) => (
          <button key={label} type="button" onClick={run} className="grid justify-items-center gap-1 text-[11px] font-semibold text-mute">
            <span className={cn("grid size-11 place-items-center rounded-full border bg-card", highlight ? "border-brand text-brand" : "border-line text-ink")}>
              <Icon className="size-[18px]" />
            </span>
            {label}
          </button>
        ))}
      </div>
      <div role="tablist" className="mb-3.5 flex shrink-0 gap-1.5 border-b border-line">
        {(["summary", "transcript", "tasks"] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={cn("-mb-px flex-1 border-b-2 px-1 pt-2 pb-2.5 text-[15px] font-bold", tab === v ? "border-brand text-ink" : "border-transparent text-mute")}>
            {t.note[v]}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "summary" && (
          <>
            <h2 className="mb-1.5 text-base font-bold">{t.note.overview}</h2>
            <p className="text-[15px]">{note.notes.overview}</p>
            <List title={t.note.decisions} items={note.notes.decisions} />
            <List title={t.note.openQuestions} items={note.notes.openQuestions} />
            <div className={cn(card, "mt-4 flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm")}>
              <span>{t.note.good}</span>
              <span className="flex gap-1">
                <button type="button" className="p-2" aria-label={t.note.yes} onClick={() => toast(t.note.thanks)}><ThumbsUp className="size-5" /></button>
                <button type="button" className="p-2" aria-label={t.note.no} onClick={() => toast(t.note.thanks)}><ThumbsDown className="size-5" /></button>
              </span>
            </div>
            {note.attribution && <p className="mt-3 text-xs text-mute">{note.attribution}</p>}
          </>
        )}
        {tab === "transcript" && <Transcript note={note} />}
        {tab === "tasks" && (
          <>
            {note.notes.actionItems.map((item, i) => (
              <TaskItem key={i} noteId={note.id} index={i} item={item} />
            ))}
            <p className="flex items-start gap-1.5 text-xs text-mute">
              <ListChecks className="size-4 shrink-0" />
              {note.notes.actionItems.length ? t.note.tasksHint : t.note.noTasks}
            </p>
          </>
        )}
      </div>

      <AskSheet note={note} open={sheet === "ask"} onClose={() => setSheet(null)} messages={messages} onAsk={(m) => setMessages((cur) => [...cur, ...m])} />
      <StyleSheet open={sheet === "style"} onClose={() => setSheet(null)} />
      <ShareSheet note={note} open={sheet === "share"} onClose={() => setSheet(null)} onFollowUp={followUp} />
    </Screen>
  );
}

export function NoteScreen({ id }: { id: string }) {
  const t = useT();
  const note = findNote(id);
  if (!note)
    return (
      <Screen className="justify-center gap-4 text-center">
        <p className="text-mute">{t.note.notFound}</p>
        <Link href="/notes" className={btn.primary}>{t.note.toNotes}</Link>
      </Screen>
    );
  return <NoteView key={note.id} note={note} />;
}
