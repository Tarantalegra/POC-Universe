"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Download, Mail, Send, Share2, Trash2, VolumeX } from "lucide-react";
import { cn } from "cn";
import { btn, field, Pills, Sheet } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { conversation, summaryMarkdown, transcriptText } from "@/lib/notes";
import { Failure, postJson, type NotesResult } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";
import { templates, type ChatMessage, type Note, type Suggestion, type Template } from "@/lib/types";

export type Message = ChatMessage;

type AskProps = { note: Note; open: boolean; onClose: () => void; messages: Message[]; busy: boolean; onAsk: (q: Suggestion) => void; onSeek?: (sec: number) => void };

// Таймкоди [1:23] у відповіді відкривають це місце запису.
function withTimestamps(text: string, onSeek?: (sec: number) => void) {
  if (!onSeek) return text;
  return text.split(/(\b\d{1,3}:[0-5]\d\b)/g).map((part, i) =>
    i % 2 ? (
      <button key={i} type="button" className="font-semibold text-brand underline" onClick={() => onSeek(Number(part.split(":")[0]) * 60 + Number(part.split(":")[1]))}>
        {part}
      </button>
    ) : (
      part
    ),
  );
}

export function AskSheet({ note, open, onClose, messages, busy, onAsk, onSeek }: AskProps) {
  const t = useT();
  const toast = useToast();
  const [text, setText] = useState("");
  const latest = useRef<HTMLDivElement>(null);
  const suggestions: Suggestion[] = [...(note.suggestions ?? []), note.followUp ?? { question: t.share.followUp }];
  const lastQuestion = messages.findLastIndex((m) => m.role === "user");
  // Показуємо останнє питання зверху, щоб відповідь (наприклад лист) читалась з початку.
  useEffect(() => {
    const id = setTimeout(() => latest.current?.scrollIntoView({ block: "start", behavior: "smooth" }), open ? 350 : 0);
    return () => clearTimeout(id);
  }, [open, messages.length]);
  const copy = (value: string) =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(value))
      .then(() => toast(t.share.copied), () => toast(t.share.failed));
  return (
    <Sheet open={open} onClose={onClose} title={t.ask.title}>
      <div aria-live="polite">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} ref={i === lastQuestion ? latest : undefined}>
              <p className="mb-2.5 ml-10 whitespace-pre-line rounded-[18px] border border-brand bg-brand px-3 py-2.5 text-[15px] text-on-brand">{m.text}</p>
            </div>
          ) : (
            <div key={i} className="mb-2.5 rounded-[18px] border border-line bg-card2 px-3 py-2.5 text-[15px]">
              <p className="whitespace-pre-line">{withTimestamps(m.text, onSeek)}</p>
              <button type="button" className="mt-1.5 flex items-center gap-1.5 py-1 text-xs font-semibold text-mute" onClick={() => copy(m.text)}>
                <Copy className="size-3.5" /> {t.ask.copy}
              </button>
            </div>
          ),
        )}
        {busy && <p className="mb-2.5 animate-pulse rounded-[18px] border border-line bg-card2 px-3 py-2.5 text-[15px] text-mute">{t.ask.thinking}</p>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {suggestions.map((q) => (
          <button key={q.question} type="button" disabled={busy && !q.answer} onClick={() => onAsk(q)} className="rounded-full bg-brand-dim px-3 py-1.5 text-left text-[13px] font-semibold text-brand-soft disabled:opacity-50">
            {q.question}
          </button>
        ))}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const q = text.trim();
          if (!q || busy) return;
          onAsk({ question: q });
          setText("");
        }}
      >
        <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder={t.ask.placeholder} aria-label={t.ask.placeholder} className={field} />
        <button type="submit" disabled={busy} aria-label={t.ask.send} className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand disabled:opacity-50">
          <Send className="size-5" />
        </button>
      </form>
    </Sheet>
  );
}

type StyleProps = { note: Note; open: boolean; onClose: () => void; onDone: () => void };

export function StyleSheet({ note, open, onClose, onDone }: StyleProps) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const example = note.isExample === true;
  const current = note.style ?? note.template;
  const currentLang = note.notesLanguage && note.notesLanguage.slice(0, 2) === "uk" ? "uk" : note.notesLanguage ? "en" : "recorded";
  // Вибір людини; поки його немає, виділено поточний стиль нотатки.
  const [pickedStyle, setStyle] = useState<Template | null>(null);
  const [pickedLang, setLang] = useState<"recorded" | "uk" | "en" | null>(null);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const style = pickedStyle ?? current;
  const lang = pickedLang ?? (example ? (currentLang === "uk" ? "uk" : "en") : currentLang);
  // Для прикладу показуємо лише те, для чого є заготовлені відповіді.
  const available = example ? templates.filter((k) => note.variants?.[`${k}:en`]) : templates;
  const languages = (example ? (["en", "uk"] as const) : (["recorded", "en", "uk"] as const)).map((v) => ({ value: v, label: v === "recorded" ? t.style.asRecorded : t.lang[v] }));

  const done = () => {
    setStyle(null);
    setLang(null);
    toast(t.style.rewritten);
    onDone();
    onClose();
  };

  const rewrite = async () => {
    if (example) {
      setState({ exampleStyle: `${style}:${lang}` });
      return done();
    }
    setBusy(true);
    try {
      const language = lang === "recorded" ? note.language : lang;
      const out = await postJson<NotesResult>("/api/notes", { ...conversation(note, s, t), style, custom, language });
      setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, title: out.title, notes: out.notes, style, notesLanguage: language, suggestions: out.suggestions.map((question) => ({ question })), followUp: undefined } : n)) }));
      done();
    } catch (e) {
      toast(e instanceof Failure && e.code === "rate" ? t.processing.errors.rate : t.style.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t.style.title}>
      {available.map((k) => (
        <button key={k} type="button" aria-pressed={style === k} onClick={() => setStyle(k)} className={cn("mb-2 w-full rounded-lg border-[1.5px] bg-app px-3.5 py-3 text-left text-[15px] font-semibold", style === k ? "border-brand" : "border-line")}>
          {t.templates[k]}
          <span className="block text-xs font-normal text-mute">{t.style.about[k]}</span>
        </button>
      ))}
      <label className="mt-3 mb-1.5 block text-[13px] font-semibold text-mute" htmlFor="own-style">{t.style.own}</label>
      <textarea id="own-style" rows={3} maxLength={500} disabled={example} value={custom} onChange={(e) => setCustom(e.target.value)} className={cn(field, "resize-none disabled:opacity-60")} placeholder={example ? t.style.exampleOnly : t.style.ownPh} />
      <span className="mt-3 mb-1.5 block text-[13px] font-semibold text-mute">{t.style.language}</span>
      <Pills value={lang} onChange={setLang} options={languages} />
      <button type="button" disabled={busy} className={cn(btn.primary, "mt-3.5 disabled:opacity-60")} onClick={rewrite}>{busy ? t.style.rewriting : t.style.rewrite}</button>
    </Sheet>
  );
}

export function ShareSheet({ note, open, onClose, onFollowUp, onDelete, onDeleteAudio }: { note: Note; open: boolean; onClose: () => void; onFollowUp: () => void; onDelete: () => void; onDeleteAudio?: () => void }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();

  const copy = (text: string) =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(() => toast(t.share.copied), () => toast(t.share.failed));

  const download = () => {
    const url = URL.createObjectURL(new Blob([summaryMarkdown(note, t)], { type: "text/markdown;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${note.title.replace(/[^\p{L}\p{N}]+/gu, "-")}.md` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t.share.saved);
  };

  const more = () => {
    if (!navigator.share) return copy(summaryMarkdown(note, t));
    navigator.share({ title: note.title, text: summaryMarkdown(note, t) }).catch(() => {});
  };

  const rows = [
    { label: t.share.copySummary, Icon: Copy, run: () => copy(summaryMarkdown(note, t)) },
    { label: t.share.copyTranscript, Icon: Copy, run: () => copy(transcriptText(note, s, t)) },
    { label: t.share.download, Icon: Download, run: download },
    { label: t.share.followUp, Icon: Mail, run: onFollowUp },
    { label: t.share.more, Icon: Share2, run: more },
    ...(onDeleteAudio ? [{ label: t.note.deleteAudio, Icon: VolumeX, run: onDeleteAudio }] : []),
    ...(note.isExample ? [] : [{ label: t.note.delete, Icon: Trash2, run: onDelete }]),
  ];
  return (
    <Sheet open={open} onClose={onClose} title={t.share.title}>
      {rows.map(({ label, Icon, run }) => (
        <button key={label} type="button" onClick={run} className="flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-[15px]">
          <Icon className="size-5 text-brand" /> {label}
        </button>
      ))}
    </Sheet>
  );
}
