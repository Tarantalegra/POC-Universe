"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, Trash2, User, X } from "lucide-react";
import { cn } from "cn";
import { card, iconBtn, Logo, Screen, Tag } from "@/components/app/kit";
import { LimitCard } from "@/components/app/limit-card";
import { useT, useToast } from "@/components/app/providers";
import { TabBar } from "@/components/app/shell";
import { features } from "@/config";
import { fmtDate, fmtTime, tpl } from "@/lib/format";
import { activeSpeakers, allNotes, openTaskCount, viewNote } from "@/lib/notes";
import { discardJob } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";

export function Home() {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = allNotes(s).map((n) => viewNote(n, s)).filter((n) => !q || [n.title, n.notes.overview, ...n.transcript.map((l) => l.text)].some((x) => x.toLowerCase().includes(q)));
  return (
    <Screen footer={<TabBar />}>
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2 md:hidden">
        <Logo label={t.home.title} />
        <div className="flex items-center gap-2">
          <Link href="/paywall" className="rounded-full bg-brand px-2.5 py-1.5 text-xs font-extrabold text-on-brand">{t.home.pro}</Link>
          <Link href="/profile" className={iconBtn} aria-label={t.nav.profile}><User className="size-5" /></Link>
        </div>
      </div>
      <h1 className="mt-4 mb-3 hidden text-2xl font-extrabold md:block">{t.home.title}</h1>
      <label className={cn(card, "mb-2.5 flex items-center gap-2 px-3 py-2.5 text-mute focus-within:border-brand")}>
        <Search className="size-4 shrink-0" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.home.search} aria-label={t.home.search} className="w-full bg-transparent text-base text-ink outline-none placeholder:text-mute" />
      </label>
      <div className="flex gap-1.5">
        <span className="rounded-full border border-brand bg-brand px-3.5 py-2 text-sm font-semibold text-on-brand">{t.home.all}</span>
        <Link href="/tasks" className="rounded-full border border-line bg-card px-3.5 py-2 text-sm font-semibold">{tpl(t.home.tasks, { n: openTaskCount(s) })}</Link>
      </div>
      <LimitCard className="mt-2.5 md:hidden" />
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
      <ul className="mt-3 grid gap-2.5">
        {found.map((n) => (
          <li key={n.id}>
            <Link href={`/notes/${n.id}`} className={cn(card, "flex items-center gap-3 p-3")}>
              <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-card2 text-[22px]">{n.emoji}</span>
              <span className="grid">
                <b className="text-[15px]">
                  {n.title}
                  {n.isExample && <Tag className="ml-1.5 align-[2px]">{t.home.example}</Tag>}
                </b>
                <span className="text-[13px] text-mute">
                  {fmtDate(n.createdAt, s.lang)} · {fmtTime(n.durationSec)} · {tpl(t.home.speakers, { n: activeSpeakers(n, s).length })}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!found.length && <p className="mt-6 text-center text-sm text-mute">{t.home.empty}</p>}
    </Screen>
  );
}
