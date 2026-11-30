"use client";
import { useEffect, useRef, useState } from "react";
import { Captions, Copy, Download, FileText, ListChecks, ListTree, Mail, NotebookText, PenLine, Printer, Send, Share2, VolumeX } from "lucide-react";
import { cn } from "cn";
import { btn, field, Pills, Sheet } from "@/components/app/kit";
import { Markdown } from "@/components/app/markdown";
import { useT, useToast } from "@/components/app/providers";
import { TelegramSend } from "@/components/app/telegram";
import { shareKinds, shareText } from "@/lib/share";
import { docx, download as save, fileName, noteBlocks, printPdf } from "@/lib/export";
import { conversation, summaryMarkdown, transcriptText } from "@/lib/notes";
import { postJson, type NotesResult, limitMessage } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";
import { keepTasks, localDate } from "@/lib/tasks";
import { templates, type ChatMessage, type Note, type Suggestion, type Template } from "@/lib/types";

export type Message = ChatMessage;

type AskProps = { open: boolean; onClose: () => void; messages: Message[]; busy: boolean; onAsk: (q: Suggestion) => void; onSeek?: (sec: number) => void; suggestions?: Suggestion[]; title?: string; extra?: (m: Message) => React.ReactNode };

function useCopy() {
  const t = useT();
  const toast = useToast();
  return (value: string) =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(value))
      .then(() => toast(t.share.copied), () => toast(t.share.failed));
}

export function AskSheet({ open, onClose, messages, busy, onAsk, onSeek, suggestions = [], title, extra }: AskProps) {
  const t = useT();
  const [text, setText] = useState("");
  const latest = useRef<HTMLDivElement>(null);
  const lastQuestion = messages.findLastIndex((m) => m.role === "user");
  // Показуємо останнє питання зверху, щоб довга відповідь читалась з початку.
  useEffect(() => {
    const id = setTimeout(() => latest.current?.scrollIntoView({ block: "start", behavior: "smooth" }), open ? 350 : 0);
    return () => clearTimeout(id);
  }, [open, messages.length]);
  const copy = useCopy();
  return (
    <Sheet open={open} onClose={onClose} title={title ?? t.ask.title}>
      <div aria-live="polite">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} ref={i === lastQuestion ? latest : undefined}>
              <p className="mb-2.5 ml-10 whitespace-pre-line rounded-[18px] border border-brand bg-brand px-3 py-2.5 text-[1.0625rem] text-on-brand">{m.text}</p>
            </div>
          ) : (
            <div key={i} className="mb-2.5 rounded-[18px] border border-line bg-card2 px-3 py-2.5 text-[1.0625rem]">
              <Markdown text={m.text.replace(/ ?\[#\d+(?:\s*,\s*#?\d+)*\]/g, "")} onSeek={onSeek} />
              {extra?.(m)}
              <button type="button" className="mt-1.5 flex items-center gap-1.5 py-1 text-xs font-semibold text-mute" onClick={() => copy(m.text.replace(/\*\*| ?\[#\d+(?:\s*,\s*#?\d+)*\]/g, ""))}>
                <Copy className="size-3.5" /> {t.ask.copy}
              </button>
            </div>
          ),
        )}
        {busy && <p className="shimmer mb-2.5 animate-pulse rounded-[18px] border border-line bg-card2 px-3 py-2.5 text-[1.0625rem] text-mute">{t.ask.thinking}</p>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {suggestions.map((q) => (
          <button key={q.question} type="button" disabled={busy && !q.answer} onClick={() => onAsk(q)} className="min-h-11 rounded-full bg-brand-dim px-3 py-1.5 text-left text-[0.8125rem] font-semibold text-brand-soft disabled:opacity-50">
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
      const out = await postJson<NotesResult>("/api/notes", { ...conversation(note, s), style, custom, language, recordedOn: localDate(Date.parse(note.createdAt)) });
      setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, speakers: n.speakers.map((sp) => ({ ...sp, name: sp.name || (out.speakers?.[sp.id] ?? "") })), title: n.renamed ? n.title : out.title, notes: keepTasks(n, out.notes, cur.doneTasks), style, notesLanguage: language, suggestions: out.suggestions.map((question) => ({ question })), followUp: undefined } : n)) }));
      done();
    } catch (e) {
      toast(limitMessage(e, t.processing.errors) ?? t.style.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t.style.title}>
      {available.map((k) => (
        <button key={k} type="button" aria-pressed={style === k} onClick={() => setStyle(k)} className={cn("mb-2 w-full rounded-lg border-[1.5px] bg-app px-3.5 py-3 text-left text-base font-semibold", style === k ? "border-brand" : "border-line")}>
          {t.templates[k]}
          <span className="block text-xs font-normal text-mute">{t.style.about[k]}</span>
        </button>
      ))}
      <label className="mt-3 mb-1.5 block text-[0.8125rem] font-semibold text-mute" htmlFor="own-style">{t.style.own}</label>
      <textarea id="own-style" rows={3} maxLength={500} disabled={example} value={custom} onChange={(e) => setCustom(e.target.value)} className={cn(field, "resize-none disabled:opacity-60")} placeholder={example ? t.style.exampleOnly : t.style.ownPh} />
      <span className="mt-3 mb-1.5 block text-[0.8125rem] font-semibold text-mute">{t.style.language}</span>
      <Pills value={lang} onChange={setLang} options={languages} />
      <button type="button" disabled={busy} className={cn(btn.primary, "mt-3.5 disabled:opacity-60", busy && "shimmer")} onClick={rewrite}>{busy ? t.style.rewriting : t.style.rewrite}</button>
    </Sheet>
  );
}

export function TelegramSheet({ note, open, onClose }: { note: Note; open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const labels = { recap: t.telegram.recap, transcript: t.note.transcript, tasks: t.note.tasks, timeline: t.note.timeline };
  const icons = { recap: NotebookText, transcript: Captions, tasks: ListChecks, timeline: ListTree };
  return (
    <Sheet open={open} onClose={onClose} title="Telegram">
      {open && <TelegramSend options={shareKinds.map((key) => ({ key, label: labels[key], Icon: icons[key], text: () => shareText(key, note, s, t) }))} />}
    </Sheet>
  );
}

export function ShareSheet({ note, open, onClose, onTelegram, onFollowUp, onDeleteAudio }: { note: Note; open: boolean; onClose: () => void; onTelegram: () => void; onFollowUp: () => void; onDeleteAudio?: () => void }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();

  const copy = useCopy();

  const download = () => {
    save(new Blob([summaryMarkdown(note, t)], { type: "text/markdown;charset=utf-8" }), `${fileName(note.title)}.md`);
    toast(t.share.saved);
  };

  const word = () => {
    save(docx(noteBlocks(note, s, t)), `${fileName(note.title)}.docx`);
    toast(t.share.savedFile);
  };

  const more = () => {
    if (!navigator.share) return copy(summaryMarkdown(note, t));
    navigator.share({ title: note.title, text: summaryMarkdown(note, t) }).catch(() => {});
  };

  // Пошта відкривається з готовим підсумком; отримувача обирає людина.
  const email = () => {
    window.location.href = mailLink(summaryMarkdown(note, t).replace(/^#{1,6} /gm, "").replace(/\*\*/g, ""), note.title);
  };

  const rows = [
    { label: "Telegram", Icon: Send, run: onTelegram },
    { label: t.share.email, Icon: Mail, run: email },
    { label: t.share.copySummary, Icon: Copy, run: () => copy(summaryMarkdown(note, t)) },
    { label: t.share.copyTranscript, Icon: Copy, run: () => copy(transcriptText(note, s, t)) },
    { label: t.share.pdf, Icon: Printer, run: () => printPdf(noteBlocks(note, s, t), note.title) },
    { label: t.share.docx, Icon: FileText, run: word },
    { label: t.share.download, Icon: Download, run: download },
    { label: t.share.followUp, Icon: PenLine, run: onFollowUp },
    { label: t.share.more, Icon: Share2, run: more },
    ...(onDeleteAudio ? [{ label: t.note.deleteAudio, Icon: VolumeX, run: onDeleteAudio }] : []),
  ];
  return (
    <Sheet open={open} onClose={onClose} title={t.share.title}>
      {rows.map(({ label, Icon, run }) => (
        <button key={label} type="button" onClick={run} className="flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-base">
          <Icon className="size-5 text-brand" /> {label}
        </button>
      ))}
    </Sheet>
  );
}

// Перший рядок «Subject:/Тема:» стає темою листа в пошті.
function mailLink(letter: string, title: string) {
  const match = letter.match(/^\s*(?:subject|тема)\s*:\s*(.*)$/im);
  const subject = match?.[1].trim() || title;
  const body = (match ? letter.replace(match[0], "") : letter).trim().replace(/\r?\n/g, "\r\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

type LetterProps = { title: string; open: boolean; onClose: () => void; letter?: string; busy: boolean; error?: string; onWrite?: () => void };

export function LetterSheet({ title, open, onClose, letter, busy, error, onWrite }: LetterProps) {
  const t = useT();
  const copy = useCopy();
  return (
    <Sheet open={open} onClose={onClose} title={t.letter.title}>
      <div aria-live="polite">
        {busy && <p className="shimmer mb-2.5 animate-pulse rounded-lg py-2 text-mute">{t.letter.writing}</p>}
        {error && !busy && <p className="mb-2.5 text-danger">{error}</p>}
        {letter && <p className={cn("whitespace-pre-line rounded-[18px] border border-line bg-card2 px-3.5 py-3 text-[1.0625rem]", busy && "opacity-50")}>{letter}</p>}
      </div>
      <div className="mt-3 grid gap-2">
        {letter && (
          <>
            <button type="button" className={btn.primary} onClick={() => copy(letter)}>
              <Copy className="size-5" /> {t.ask.copy}
            </button>
            <a className={btn.ghost} href={mailLink(letter, title)}>
              <Mail className="size-5" /> {t.letter.openMail}
            </a>
          </>
        )}
        {onWrite && (
          <button type="button" disabled={busy} className="p-2.5 text-sm text-mute underline disabled:opacity-50" onClick={onWrite}>
            {letter ? t.letter.again : t.letter.write}
          </button>
        )}
      </div>
    </Sheet>
  );
}
