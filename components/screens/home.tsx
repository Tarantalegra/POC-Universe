"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, Sparkles, Trash2, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { cn } from "cn";
import { AskAll } from "@/components/app/ask-all";
import { Avatar } from "@/components/app/avatar";
import { card, iconBtn, Logo, Screen } from "@/components/app/kit";
import { LimitCard } from "@/components/app/limit-card";
import { NoteCard } from "@/components/app/note-card";
import { NoteMenu } from "@/components/app/note-menu";
import { useT, useToast } from "@/components/app/providers";
import { TabBar } from "@/components/app/shell";
import { features } from "@/config";
import { fmtTime, tpl } from "@/lib/format";
import { allNotes, viewNote } from "@/lib/notes";
import { discardJob } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";
import { openTaskCount } from "@/lib/tasks";

export function Home() {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);
  // id лишається й після закриття, щоб меню не порожніло під час анімації.
  const [menu, setMenu] = useState({ id: "", open: false });
  const q = query.trim().toLowerCase();
  const found = allNotes(s).map((n) => viewNote(n, s)).filter((n) => !q || [n.title, n.notes.overview, ...n.transcript.map((l) => l.text)].some((x) => x.toLowerCase().includes(q)));
  return (
    <Screen footer={<TabBar />}>
      <h1 className="sr-only md:hidden">{t.home.title}</h1>
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2 md:hidden">
        <Logo label={t.home.title} />
        <div className="flex items-center gap-2">
          <Link href="/paywall" className="grid min-h-11 min-w-11 place-items-center rounded-full bg-brand px-2.5 text-xs font-extrabold text-on-brand">{t.home.pro}</Link>
          <Link href="/profile" className={cn(iconBtn, "overflow-hidden")} aria-label={t.nav.profile}><Avatar className="size-full" /></Link>
        </div>
      </div>
      <h1 className="mt-4 mb-3 hidden text-2xl font-extrabold md:block">{t.home.title}</h1>
      <label className={cn(card, "mb-2.5 flex min-h-11 shrink-0 items-center gap-2 px-3 text-mute focus-within:border-brand")}>
        <Search className="size-4 shrink-0" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.home.search} aria-label={t.home.search} className="h-11 w-full bg-transparent text-base text-ink outline-none placeholder:text-mute" />
      </label>
      <div className="flex gap-1.5">
        <span className="grid min-h-11 place-items-center rounded-full border border-brand bg-brand px-3.5 text-sm font-semibold text-on-brand">{t.home.all}</span>
        <Link href="/tasks" className="grid min-h-11 place-items-center rounded-full border border-line bg-card px-3.5 text-sm font-semibold">{tpl(t.home.tasks, { n: openTaskCount(s) })}</Link>
        <button type="button" onClick={() => setAsking(true)} className="ml-auto flex min-h-11 items-center gap-1.5 rounded-full border border-brand bg-brand-dim px-3.5 text-sm font-semibold text-brand">
          <Sparkles className="size-4" /> {t.home.askAll}
        </button>
      </div>
      <LimitCard compact className="mt-2.5 md:hidden" />
      {s.job && (
        <div className="mt-2 flex shrink-0 items-center gap-2.5 rounded-card border border-brand bg-brand-dim px-3.5 py-3 text-sm">
          <span className="grid flex-1">
            <b>{t.home.unfinished}{s.job.durationSec ? ` · ${fmtTime(s.job.durationSec)}` : ""}</b>
            {s.job.status === "error" && <span className="text-mute">{t.processing.failed}</span>}
          </span>
          <Link href="/processing" className="rounded-full bg-brand px-3 py-1.5 text-xs font-extrabold text-on-brand">{t.home.makeNotes}</Link>
          <button type="button" className="p-1 text-mute" aria-label={t.home.discard} onClick={discardJob}><Trash2 className="size-4" /></button>
        </div>
      )}
      {features.google && !s.signInDismissed && (
        <div className={cn(card, "mt-2 flex items-center gap-2.5 px-3.5 py-3 text-sm")}>
          <b className="flex-1">{t.home.saveTitle}</b>
          <button type="button" className="rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-app" onClick={() => toast(t.common.later)}>{t.home.signIn}</button>
          <button type="button" className="p-1 text-mute" aria-label={t.home.dismiss} onClick={() => setState({ signInDismissed: true })}><X className="size-4" /></button>
        </div>
      )}
      <ul className="relative mt-3 grid gap-2.5">
        {/* Під час пошуку список міняється одразу; видалена картка зникає плавно. */}
        <AnimatePresence key={q} mode="popLayout" initial={false}>
          {found.map((n, i) => (
            <NoteCard key={n.id} note={n} order={i} onMenu={n.isExample ? undefined : () => setMenu({ id: n.id, open: true })} />
          ))}
        </AnimatePresence>
      </ul>
      {!found.length && <p className="panel mt-3 p-4 text-center text-sm text-mute">{t.home.empty}</p>}
      <AskAll open={asking} onClose={() => setAsking(false)} />
      <NoteMenu note={s.notes.find((n) => n.id === menu.id)} open={menu.open} onClose={() => setMenu((m) => ({ ...m, open: false }))} />
    </Screen>
  );
}
