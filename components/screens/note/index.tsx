"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AudioLines, Ellipsis, Send, Share, Sparkles, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import { cn } from "cn";
import { btn, card, iconBtn, Screen, Tag, TopBar } from "@/components/app/kit";
import { useHydrated, useNow, useT, useToast } from "@/components/app/providers";
import { NoteMenu } from "@/components/app/note-menu";
import { CountUp } from "@/components/app/count-up";
import { Markdown } from "@/components/app/markdown";
import { NoteIcon } from "@/components/app/note-icon";
import { TaskEditor } from "@/components/app/task-editor";
import { TaskItem } from "@/components/app/task-item";
import { deleteAudio } from "@/lib/idb";
import { fmtDate, fmtLanguage, fmtTime, tpl } from "@/lib/format";
import { activeSpeakers, conversation, findNote, viewNote } from "@/lib/notes";
import { postJson, reprocess, limitMessage } from "@/lib/pipeline";
import { drop } from "@/lib/sound";
import { setState, useStore } from "@/lib/store";
import { clearFocus, isOverdue, localDate, noteRows, peekFocus } from "@/lib/tasks";
import type { Note, Suggestion } from "@/lib/types";
import { Player, useAudio } from "./player";
import { AddAudio } from "./add-audio";
import { AskSheet, LetterSheet, type Message, ShareSheet, StyleSheet, TelegramSheet } from "./sheets";
import { SpeakersSheet } from "./speakers-sheet";
import { SummaryEditor } from "./summary-editor";
import { Timeline } from "./timeline";
import { Transcript } from "./transcript";
import { useLocalAudio } from "./use-local-audio";
import { SwipePanel, Tabs } from "./tabs";

const tabs = ["summary", "timeline", "transcript"] as const;
type Tab = (typeof tabs)[number];

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="panel mt-2.5 px-3.5 py-3">
      <h2 className="mb-1.5 text-base font-bold">{title}</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-[1.0625rem]">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </section>
  );
}

function NoteView({ note }: { note: Note }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  // Секунда, яку відкрили із завдання: показуємо це місце в розшифровці.
  const [focus, setFocusAt] = useState(() => peekFocus(note.id));
  const [{ tab, direction }, setView] = useState<{ tab: Tab; direction: number }>({ tab: focus === undefined ? "summary" : "transcript", direction: 0 });
  const area = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const setTab = (next: Tab) => {
    if (next !== tab) drop();
    setView((v) => (v.tab === next ? v : { tab: next, direction: tabs.indexOf(next) > tabs.indexOf(v.tab) ? 1 : -1 }));
    // Якщо вкладки вже прилипли, нову починаємо з початку.
    const mark = top.current;
    const scroller = mark?.closest("[data-scroll]");
    if (mark && scroller) {
      const hidden = scroller.getBoundingClientRect().top - mark.getBoundingClientRect().top;
      if (hidden > 0) scroller.scrollTop -= hidden;
    }
  };
  const [editing, setEditing] = useState<string>();
  const [textEdit, setTextEdit] = useState(false);
  const now = useNow();
  useEffect(clearFocus, []);
  const [sheet, setSheet] = useState<null | "ask" | "style" | "share" | "speakers" | "letter" | "menu" | "telegram">(null);
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(note.chat);
  const [busy, setBusy] = useState(false);
  const [audioRef, audio] = useAudio();
  const local = useLocalAudio(note);
  const audioSrc = local.src;
  const addAudio = local.lost ? <AddAudio note={note} onAdded={local.reload} /> : undefined;
  // Лист після зустрічі живе окремо від «Спитати» і зберігається в нотатці.
  const letter = note.letter ?? note.followUp?.answer;
  useEffect(() => {
    if (focus !== undefined && audioSrc && audioRef.current) audioRef.current.currentTime = focus;
  }, [focus, audioSrc, audioRef]);
  const tasks = noteRows(note, s);
  const [writing, setWriting] = useState(false);
  const [letterError, setLetterError] = useState<string>();

  // Чат власної нотатки зберігаємо разом із нею.
  const add = (...next: Message[]) => {
    setMessages((cur) => [...cur, ...next]);
    if (!note.isExample) setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, chat: [...n.chat, ...next].slice(-30) } : n)) }));
  };

  // У прикладі готові відповіді вже є; решту питань модель відповідає за розшифровкою.
  const ask = async ({ question, answer }: Suggestion) => {
    if (answer) return add({ role: "user", text: question }, { role: "assistant", text: answer });
    if (busy) return;
    add({ role: "user", text: question });
    setBusy(true);
    try {
      const out = await postJson<{ answer: string }>("/api/chat", { ...conversation(note, s), history: messages, question });
      add({ role: "assistant", text: out.answer });
    } catch (e) {
      add({ role: "assistant", text: limitMessage(e, t.processing.errors) ?? t.ask.error });
    } finally {
      setBusy(false);
    }
  };

  const writeLetter = async () => {
    if (writing) return;
    setWriting(true);
    setLetterError(undefined);
    try {
      const out = await postJson<{ answer: string }>("/api/chat", { ...conversation(note, s), history: [], question: t.share.followUp, letter: true });
      setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, letter: out.answer } : n)) }));
    } catch (e) {
      setLetterError(limitMessage(e, t.processing.errors) ?? t.letter.failed);
    } finally {
      setWriting(false);
    }
  };

  const followUp = () => {
    setSheet("letter");
    if (!letter) void writeLetter();
  };

  const actions = [
    { label: t.note.ask, Icon: Sparkles, run: () => setSheet("ask") },
    { label: t.note.style, Icon: AudioLines, run: () => setSheet("style") },
    {
      label: t.note.spk,
      Icon: Users,
      run: () => setSheet("speakers"),
    },
    { label: "Telegram", Icon: Send, run: () => setSheet("telegram") },
  ];

  return (
    <Screen footer={<Player audioRef={audioRef} audio={audio} src={audioSrc} durationSec={note.durationSec} lost={addAudio} />}>
      <TopBar
        back="/notes"
        right={
          <>
            {note.isExample && <Tag>{t.home.example}</Tag>}
            <button type="button" className={iconBtn} aria-label={t.share.title} onClick={() => setSheet("share")}>
              <Share className="size-5" />
            </button>
            {!note.isExample && (
              <button type="button" className={iconBtn} aria-label={t.note.more} onClick={() => setSheet("menu")}>
                <Ellipsis className="size-5" />
              </button>
            )}
          </>
        }
      />
      <div className="panel mb-3 shrink-0 px-3.5 pt-3">
      <h1 className="mb-1.5 text-[1.5625rem] font-extrabold leading-tight tracking-tight text-balance">
        <NoteIcon type={note.template} className="mr-2.5 inline-block size-11 align-middle" />
        {note.title}
      </h1>
      <p className="mb-2.5 text-[0.8125rem] text-mute">
        <CountUp value={note.durationSec} format={fmtTime} /> · {fmtDate(note.createdAt, s.lang)} · <b className="text-brand"><CountUp value={activeSpeakers(note, s).length} format={(n) => tpl(t.note.speakers, { n })} /></b> · {fmtLanguage(note.notesLanguage ?? note.language, s.lang)}
      </p>
      {note.context && (
        <details className="mb-3 shrink-0 rounded-lg bg-brand-dim px-3 text-[0.8125rem] text-brand-soft">
          <summary className="cursor-pointer truncate py-3">
            <b className="text-brand">{t.note.context}:</b> {note.context}
          </summary>
          <p className="pb-3">{note.context}</p>
        </details>
      )}
      <div className="mb-3 grid grid-cols-4 gap-1">
        {actions.map(({ label, Icon, run }) => (
          <button key={label} type="button" onClick={run} className="grid justify-items-center gap-1 text-xs font-semibold text-mute">
            <span className="orb grid size-12 place-items-center rounded-full border border-brand bg-brand-dim text-brand">
              <Icon className="size-5" />
            </span>
            {label}
          </button>
        ))}
      </div>
      </div>
      {note.cutFrom !== undefined && (
        <div className="mb-3 shrink-0 rounded-card border border-danger px-3 py-2.5 text-sm" role="status">
          <p>{note.cutFrom ? tpl(t.note.cut, { done: fmtTime(note.durationSec), total: fmtTime(note.cutFrom) }) : tpl(t.note.cutUnknown, { done: fmtTime(note.durationSec) })}</p>
          {audioSrc && (
            <button type="button" className={cn(btn.primary, "mt-2 min-h-11")} onClick={() => (reprocess(note) ? router.push("/processing") : toast(t.newNote.pending))}>
              {t.note.processAll}
            </button>
          )}
        </div>
      )}
      <div ref={top} />
      <div ref={area} className="contents">
      <Tabs value={tab} onChange={setTab} options={tabs.map((v) => ({ value: v, label: t.note[v] }))} />

      <SwipePanel area={area} id={tab} labelledBy={`tab-${tab}`} direction={direction} index={tabs.indexOf(tab)} count={tabs.length} onIndex={(i) => setTab(tabs[i])} locked={textEdit}>
        {tab === "summary" && textEdit && <SummaryEditor note={note} onDone={() => setTextEdit(false)} />}
        {tab === "summary" && !textEdit && (
          <>
            {note.notes.custom && (
              <div className={cn(card, "mb-4 p-3.5")}>
                <Markdown text={note.notes.custom} />
              </div>
            )}
            <section className="panel px-3.5 py-3">
              <h2 className="mb-1.5 text-base font-bold">{t.note.overview}</h2>
              <p className="text-[1.0625rem]">{note.notes.overview}</p>
            </section>
            <List title={t.note.keyPoints} items={note.notes.keyPoints ?? []} />
            <List title={t.note.decisions} items={note.notes.decisions} />
            {tasks.length > 0 && (
              <section className="panel mt-2.5 px-2.5 pt-3 pb-0.5">
                <h2 className="mb-2 px-1 text-base font-bold">{t.note.tasks}</h2>
                {tasks.map((r) => (
                  <TaskItem
                    key={r.key}
                    row={r}
                    overdue={now !== null && isOverdue(r, localDate(now))}
                    from={r.item.at === undefined ? undefined : fmtTime(r.item.at)}
                    onOpen={
                      r.item.at === undefined
                        ? undefined
                        : () => {
                            setFocusAt(r.item.at);
                            setTab("transcript");
                          }
                    }
                    onEdit={note.isExample ? undefined : () => setEditing(r.key)}
                  />
                ))}
              </section>
            )}
            <List title={t.note.openQuestions} items={note.notes.openQuestions} />
            <div className={cn(card, "mt-4 flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm")}>
              <span>{t.note.good}</span>
              <span className="flex gap-1">
                <button type="button" className="grid size-11 place-items-center" aria-label={t.note.yes} onClick={() => toast(t.note.thanks)}><ThumbsUp className="size-5" /></button>
                <button type="button" className="grid size-11 place-items-center" aria-label={t.note.no} onClick={() => toast(t.note.thanks)}><ThumbsDown className="size-5" /></button>
              </span>
            </div>
            {note.attribution && <p className="panel mt-3 px-3.5 py-2.5 text-xs text-mute">{note.attribution}</p>}
          </>
        )}
        {tab === "transcript" && textEdit && (
          <div className="panel mb-3 flex items-center justify-between gap-2 px-3.5 py-2 text-xs text-mute">
            <span>{t.note.editLines}</span>
            <button type="button" className={cn(btn.ghost, "min-h-10 w-auto text-sm")} onClick={() => setTextEdit(false)}>{t.note.editDone}</button>
          </div>
        )}
        {tab === "transcript" && <Transcript textEdit={textEdit} note={note} audio={audio} hasAudio={Boolean(audioSrc)} addAudio={addAudio} focus={focus} />}
        {tab === "timeline" && <Timeline note={note} audio={audio} onSeek={audioSrc ? (sec) => audio.playFrom(sec) : undefined} />}
      </SwipePanel>
      </div>

      <TelegramSheet note={note} open={sheet === "telegram"} onClose={() => setSheet(null)} />
      <AskSheet suggestions={note.suggestions} open={sheet === "ask"} onClose={() => setSheet(null)} messages={messages} busy={busy} onAsk={ask} onSeek={audioSrc ? (sec) => audio.playFrom(sec) : undefined} />
      <StyleSheet note={note} open={sheet === "style"} onClose={() => setSheet(null)} onDone={() => setTab("summary")} />
      <ShareSheet note={note} open={sheet === "share"} onClose={() => setSheet(null)} onTelegram={() => setSheet("telegram")} onFollowUp={followUp} onDeleteAudio={audioSrc && !note.isExample ? () => {
          setSheet(null);
          deleteAudio(note.id).catch(() => {});
          setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, audioType: undefined } : n)) }));
          toast(t.note.audioDeleted);
        } : undefined} />
      <SpeakersSheet note={note} open={sheet === "speakers"} onClose={() => setSheet(null)} audio={audio} hasAudio={Boolean(audioSrc)} addAudio={addAudio} />
      <LetterSheet title={note.title} open={sheet === "letter"} onClose={() => setSheet(null)} letter={letter} busy={writing} error={letterError} onWrite={note.isExample ? undefined : writeLetter} />
      <TaskEditor target={tasks.find((r) => r.key === editing)} onClose={() => setEditing(undefined)} />
      <NoteMenu
        onEdit={() => {
          if (tab === "timeline") setTab("summary");
          setTextEdit(true);
        }}
        note={note.isExample ? undefined : note} open={sheet === "menu"} onClose={() => setSheet(null)} onDelete={() => router.replace("/notes")} />
    </Screen>
  );
}

export function NoteScreen({ id }: { id: string }) {
  const t = useT();
  const s = useStore();
  const hydrated = useHydrated();
  const found = findNote(id, s);
  const note = found && viewNote(found, s);
  // Власні нотатки є лише в браузері: до гідрації не кажемо «не знайдено».
  if (!note && !hydrated) return <Screen>{null}</Screen>;
  if (!note)
    return (
      <Screen className="justify-center gap-4 text-center">
        <p className="text-mute">{t.note.notFound}</p>
        <Link href="/notes" className={btn.primary}>{t.note.toNotes}</Link>
      </Screen>
    );
  return <NoteView key={note.id} note={note} />;
}
