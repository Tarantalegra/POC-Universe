"use client";
import { useState } from "react";
import { Copy, Download, Mail, Send, Share2 } from "lucide-react";
import { cn } from "cn";
import { btn, field, Pills, Sheet } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { summaryMarkdown, transcriptText } from "@/lib/notes";
import { useStore } from "@/lib/store";
import type { Note, Suggestion } from "@/lib/types";

export type Message = { role: "user" | "assistant"; text: string };

export function AskSheet({ note, open, onClose, messages, onAsk }: { note: Note; open: boolean; onClose: () => void; messages: Message[]; onAsk: (m: Message[]) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const suggestions = [...(note.suggestions ?? []), ...(note.followUp ? [note.followUp] : [])];
  const ask = (q: Suggestion) => onAsk([{ role: "user", text: q.question }, { role: "assistant", text: q.answer }]);
  return (
    <Sheet open={open} onClose={onClose} title={t.ask.title}>
      <div aria-live="polite">
        {messages.map((m, i) => (
          <p key={i} className={cn("mb-2.5 whitespace-pre-line rounded-[18px] border px-3 py-2.5 text-[15px]", m.role === "user" ? "ml-10 border-brand bg-brand text-on-brand" : "border-line bg-card2")}>
            {m.text}
          </p>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {suggestions.map((q) => (
          <button key={q.question} type="button" onClick={() => ask(q)} className="rounded-full bg-brand-dim px-3 py-1.5 text-left text-[13px] font-semibold text-brand-soft">
            {q.question}
          </button>
        ))}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const q = text.trim();
          if (!q) return;
          ask({ question: q, answer: t.ask.pending });
          setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.ask.placeholder} aria-label={t.ask.placeholder} className={field} />
        <button type="submit" aria-label={t.ask.send} className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
          <Send className="size-5" />
        </button>
      </form>
    </Sheet>
  );
}

const styleKeys = ["meeting", "lecture", "interview", "client", "recap"] as const;

export function StyleSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const [style, setStyle] = useState<(typeof styleKeys)[number]>("meeting");
  const [lang, setLang] = useState<"recorded" | "uk">("recorded");
  return (
    <Sheet open={open} onClose={onClose} title={t.style.title}>
      {styleKeys.map((k) => (
        <button key={k} type="button" aria-pressed={style === k} onClick={() => setStyle(k)} className={cn("mb-2 w-full rounded-lg border-[1.5px] bg-app px-3.5 py-3 text-left text-[15px] font-semibold", style === k ? "border-brand" : "border-line")}>
          {t.style.list[k].name}
          <span className="block text-xs font-normal text-mute">{t.style.list[k].about}</span>
        </button>
      ))}
      <label className="mt-3 mb-1.5 block text-[13px] font-semibold text-mute" htmlFor="own-style">{t.style.own}</label>
      <textarea id="own-style" rows={3} className={cn(field, "resize-none")} placeholder={t.style.ownPh} />
      <span className="mt-3 mb-1.5 block text-[13px] font-semibold text-mute">{t.style.language}</span>
      <Pills value={lang} onChange={setLang} options={[{ value: "recorded", label: t.style.asRecorded }, { value: "uk", label: t.lang.uk }]} />
      <button type="button" className={cn(btn.primary, "mt-3.5")} onClick={() => toast(t.common.later)}>{t.style.rewrite}</button>
    </Sheet>
  );
}

export function ShareSheet({ note, open, onClose, onFollowUp }: { note: Note; open: boolean; onClose: () => void; onFollowUp: () => void }) {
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
