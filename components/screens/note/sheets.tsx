"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Download, Mail, Send, Share2, Trash2 } from "lucide-react";
import { cn } from "cn";
import { btn, field, Pills, Sheet } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { conversation, summaryMarkdown, transcriptText } from "@/lib/notes";
import { Failure, postJson, type NotesResult } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";
import type { ChatMessage, Note, Suggestion } from "@/lib/types";

export type Message = ChatMessage;

type AskProps = { note: Note; open: boolean; onClose: () => void; messages: Message[]; busy: boolean; onAsk: (q: Suggestion) => void };

export function AskSheet({ note, open, onClose, messages, busy, onAsk }: AskProps) {
  const t = useT();
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const suggestions: Suggestion[] = [...(note.suggestions ?? []), note.followUp ?? { question: t.share.followUp }];
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, busy]);
  return (
    <Sheet open={open} onClose={onClose} title={t.ask.title}>
      <div aria-live="polite">
        {messages.map((m, i) => (
          <p key={i} className={cn("mb-2.5 whitespace-pre-line rounded-[18px] border px-3 py-2.5 text-[15px]", m.role === "user" ? "ml-10 border-brand bg-brand text-on-brand" : "border-line bg-card2")}>
            {m.text}
          </p>
        ))}
        {busy && <p className="mb-2.5 animate-pulse rounded-[18px] border border-line bg-card2 px-3 py-2.5 text-[15px] text-mute">{t.ask.thinking}</p>}
        <div ref={end} />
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

const styleKeys = ["meeting", "lecture", "interview", "client", "recap"] as const;

export function StyleSheet({ note, open, onClose }: { note: Note; open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [style, setStyle] = useState<(typeof styleKeys)[number]>("meeting");
  const [lang, setLang] = useState<"recorded" | "uk" | "en">("recorded");
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);

  const rewrite = async () => {
    if (note.isExample) return toast(t.style.exampleOnly);
    setBusy(true);
    try {
      const language = lang === "recorded" ? note.language : lang;
      const out = await postJson<NotesResult>("/api/notes", { ...conversation(note, s, t), style, custom, language });
      setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, notes: out.notes } : n)) }));
      toast(t.style.rewritten);
      onClose();
    } catch (e) {
      toast(e instanceof Failure && e.code === "rate" ? t.processing.errors.rate : t.style.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t.style.title}>
      {styleKeys.map((k) => (
        <button key={k} type="button" aria-pressed={style === k} onClick={() => setStyle(k)} className={cn("mb-2 w-full rounded-lg border-[1.5px] bg-app px-3.5 py-3 text-left text-[15px] font-semibold", style === k ? "border-brand" : "border-line")}>
          {t.style.list[k].name}
          <span className="block text-xs font-normal text-mute">{t.style.list[k].about}</span>
        </button>
      ))}
      <label className="mt-3 mb-1.5 block text-[13px] font-semibold text-mute" htmlFor="own-style">{t.style.own}</label>
      <textarea id="own-style" rows={3} maxLength={500} value={custom} onChange={(e) => setCustom(e.target.value)} className={cn(field, "resize-none")} placeholder={t.style.ownPh} />
      <span className="mt-3 mb-1.5 block text-[13px] font-semibold text-mute">{t.style.language}</span>
      <Pills value={lang} onChange={setLang} options={[{ value: "recorded", label: t.style.asRecorded }, { value: "en", label: t.lang.en }, { value: "uk", label: t.lang.uk }]} />
      <button type="button" disabled={busy} className={cn(btn.primary, "mt-3.5 disabled:opacity-60")} onClick={rewrite}>{busy ? t.style.rewriting : t.style.rewrite}</button>
    </Sheet>
  );
}

export function ShareSheet({ note, open, onClose, onFollowUp, onDelete }: { note: Note; open: boolean; onClose: () => void; onFollowUp: () => void; onDelete: () => void }) {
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
    { label: t.share.telegram, Icon: Send, run: () => toast(t.common.later) },
    { label: t.share.followUp, Icon: Mail, run: onFollowUp },
    { label: t.share.more, Icon: Share2, run: more },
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
