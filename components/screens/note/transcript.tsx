"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { cn } from "cn";
import { brand } from "@/brand";
import { btn, field } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { fmtTime, tpl } from "@/lib/format";
import { activeSpeakers, resolveSpeaker, speakerLines, speakerName } from "@/lib/notes";
import { setState, useStore } from "@/lib/store";
import type { Note } from "@/lib/types";
import { useAudioTime, type Audio } from "./player";
import { SpokenText, useWords } from "./spoken-text";

// Скільки слів уже почалося на цей момент.
const countUpTo = (times: number[], time: number) => {
  let n = 0;
  while (n < times.length && times[n] <= time) n++;
  return n;
};

export const colorOf = (note: Note, id: string) => brand.speakerColors[Math.max(0, note.speakers.findIndex((s) => s.id === id)) % brand.speakerColors.length];
export const saveName = (noteId: string, id: string, name: string) => setState((s) => ({ speakerNames: { ...s.speakerNames, [`${noteId}:${id}`]: name } }));

function WhoCard({ note, audio, hasAudio, addAudio }: { note: Note; audio: Audio; hasAudio: boolean; addAudio?: React.ReactNode }) {
  const t = useT();
  const s = useStore();
  const [name, setName] = useState("");
  const speakers = activeSpeakers(note, s);
  const index = speakers.findIndex((sp) => {
    const key = `${note.id}:${sp.id}`;
    return !sp.name && !s.speakerNames[key] && !s.whoSkipped.includes(key);
  });
  if (index < 0) return null;
  const id = speakers[index].id;
  const lines = speakerLines(note, id, s);
  const quote = [...lines].sort((a, b) => b.text.length - a.text.length)[0];
  const seconds = Math.round(lines.reduce((sum, l) => sum + l.end - l.start, 0));
  return (
    <form
      className="mb-3.5 rounded-card border border-brand bg-brand-dim p-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) saveName(note.id, id, name.trim());
        setName("");
      }}
    >
      <div className="mb-2 flex items-center justify-between">
        <b>{t.note.whoTitle}</b>
        <span className="text-mute">{tpl(t.note.whoCount, { i: index + 1, n: speakers.length })}</span>
      </div>
      <div className="flex items-center gap-2.5">
        <button type="button" disabled={!hasAudio || !quote} onClick={() => quote && audio.playFrom(quote.start, quote.end + 1)} title={hasAudio ? t.note.play : t.note.noAudio} aria-label={t.note.play} className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand disabled:opacity-50">
          <Play className="size-4" />
        </button>
        <span className="text-[0.8125rem] text-mute">
          {speakerName(note, id, s, t)} · {tpl(t.note.spoke, { time: fmtTime(seconds) })}
        </span>
      </div>
      {addAudio && <div className="mt-2">{addAudio}</div>}
      {quote && <blockquote className="my-2 text-base">“{quote.text}”</blockquote>}
      <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder={t.note.namePh} aria-label={t.note.namePh} />
      <div className="mt-2 flex gap-2">
        <button type="submit" className="min-h-11 flex-1 rounded-xl border border-brand bg-card p-2 text-[0.8125rem] font-semibold text-brand">{t.common.save}</button>
        <button type="button" className="min-h-11 flex-1 rounded-xl border border-line bg-card p-2 text-[0.8125rem] font-semibold" onClick={() => setState((cur) => ({ whoSkipped: [...cur.whoSkipped, `${note.id}:${id}`] }))}>
          {t.note.notNow}
        </button>
      </div>
    </form>
  );
}

// Правка однієї репліки. Час слів старого тексту більше не пасує.
function LineEditor({ note, index, onDone }: { note: Note; index: number; onDone: () => void }) {
  const t = useT();
  const [text, setText] = useState(note.transcript[index].text);
  return (
    <form
      className="grid gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        const next = text.trim();
        if (next && next !== note.transcript[index].text)
          setState((s) => ({ notes: s.notes.map((n) => (n.id === note.id ? { ...n, transcript: n.transcript.map((l, i) => (i === index ? { speaker: l.speaker, start: l.start, end: l.end, text: next } : l)) } : n)) }));
        onDone();
      }}
    >
      <textarea autoFocus aria-label={t.note.lineText} className={`${field} field-sizing-content min-h-16 text-[1.0625rem]`} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex gap-3 text-sm">
        <button type="submit" className="py-1 font-bold text-brand">{t.common.save}</button>
        <button type="button" className="py-1 text-mute" onClick={onDone}>{t.common.cancel}</button>
      </div>
    </form>
  );
}

function SpeakerDialog({ note, id, onClose }: { note: Note; id: string; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [name, setName] = useState(s.speakerNames[`${note.id}:${id}`] ?? "");
  const others = activeSpeakers(note, s).filter((sp) => sp.id !== id);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="max-w-[360px]! gap-3 rounded-[24px] bg-card2 p-5">
        <DialogTitle className="text-lg font-extrabold">{t.note.editSpeaker}</DialogTitle>
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            saveName(note.id, id, name.trim());
            onClose();
          }}
        >
          <label htmlFor="speaker-name" className="text-[0.8125rem] font-semibold text-mute">{t.note.rename}</label>
          <input id="speaker-name" className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder={speakerName(note, id, s, t)} />
          <button type="submit" className={btn.primary}>{t.common.save}</button>
        </form>
        {others.length > 0 && (
          <>
            <span className="text-[0.8125rem] font-semibold text-mute">{t.note.merge}</span>
            <div className="flex flex-wrap gap-1.5">
              {others.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className="rounded-full border border-line bg-card px-3 py-2 text-sm font-semibold"
                  onClick={() => {
                    setState((cur) => ({ speakerMerges: { ...cur.speakerMerges, [`${note.id}:${id}`]: o.id } }));
                    toast(t.note.merged);
                    onClose();
                  }}
                >
                  {speakerName(note, o.id, s, t)}
                </button>
              ))}
            </div>
          </>
        )}
        <button type="button" className="text-sm text-mute underline" onClick={onClose}>{t.common.cancel}</button>
      </DialogContent>
    </Dialog>
  );
}

export function Transcript({ note, audio, hasAudio, addAudio, focus, textEdit }: { note: Note; audio: Audio; hasAudio: boolean; addAudio?: React.ReactNode; focus?: number; textEdit?: boolean }) {
  const t = useT();
  const s = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [line, setLine] = useState<number | null>(null);
  const words = useWords(note.transcript);
  const list = useRef<HTMLUListElement>(null);
  const touched = useRef(0);
  const playFrom = useRef(audio.playFrom);
  useEffect(() => {
    playFrom.current = audio.playFrom;
  });
  const seek = useCallback((sec: number) => playFrom.current(sec), []);

  // Поки не почали слухати, текст не сіріє.
  const time = useAudioTime(audio, (sec) => (hasAudio && (audio.playing || sec > 0) ? sec + 0.05 : -1));
  const active = time < 0 ? -1 : words.findLastIndex((x) => x.times[0] <= time);
  const focused = focus === undefined ? -1 : Math.max(0, note.transcript.findLastIndex((l) => l.start <= focus + 0.5));
  useEffect(() => {
    if (focused < 0) return;
    touched.current = Date.now();
    list.current?.children[focused]?.scrollIntoView({ block: "center" });
  }, [focused]);

  // Під час відтворення тримаємо поточну репліку на екрані, доки людина сама не гортає.
  useEffect(() => {
    if (active < 0 || !audio.playing || Date.now() - touched.current < 4000) return;
    list.current?.children[active]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [active, audio.playing]);
  return (
    <>
      <WhoCard note={note} audio={audio} hasAudio={hasAudio} addAudio={addAudio} />
      {note.attribution && <p className="panel mb-2.5 px-3.5 py-2.5 text-xs text-mute">{note.attribution}</p>}
      <ul ref={list} className="panel px-3.5 pt-3.5 pb-0.5" onWheel={() => (touched.current = Date.now())} onTouchMove={() => (touched.current = Date.now())}>
        {note.transcript.map((row, i) => {
          const id = resolveSpeaker(note, row.speaker, s);
          return (
            <li key={i} className={cn("mb-3 flex scroll-mt-20 gap-2.5 text-[1.0625rem]", i === focused && "rounded-lg ring-2 ring-brand ring-offset-4 ring-offset-card")}>
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold text-app")} style={{ background: colorOf(note, id) }}>
                {speakerName(note, id, s, t) === tpl(t.note.speaker, { id }) ? id : speakerName(note, id, s, t).slice(0, 1).toUpperCase()}
              </span>
              <div className="flex-1">
                <button type="button" className="text-[0.8125rem] font-bold" onClick={() => setEditing(id)} title={t.note.editSpeaker}>
                  {speakerName(note, id, s, t)}
                </button>
                <button
                  type="button"
                  disabled={!hasAudio}
                  onClick={() => audio.playFrom(row.start)}
                  aria-label={`${t.note.play} ${fmtTime(row.start)}`}
                  className="ml-1.5 text-[0.8125rem] tabular-nums text-mute underline-offset-2 enabled:underline"
                >
                  {fmtTime(row.start)}
                </button>
                {textEdit && line === i ? (
                  <LineEditor note={note} index={i} onDone={() => setLine(null)} />
                ) : textEdit ? (
                  <button type="button" className="block w-full rounded-lg border border-dashed border-line px-2 py-1 text-left" onClick={() => setLine(i)}>{row.text}</button>
                ) : (
                <SpokenText
                  words={words[i].words}
                  times={words[i].times}
                  spoken={time < 0 ? 0 : countUpTo(words[i].times, time)}
                  current={i === active}
                  onSeek={hasAudio ? seek : undefined}
                />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {editing && <SpeakerDialog note={note} id={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
