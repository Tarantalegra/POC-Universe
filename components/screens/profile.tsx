"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Languages, Mic, Send, Trash2 } from "lucide-react";
import { cn } from "cn";
import { btn, card, Screen, TopBar } from "@/components/app/kit";
import { LimitCard } from "@/components/app/limit-card";
import { useT, useToast } from "@/components/app/providers";
import { TabBar } from "@/components/app/shell";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { features } from "@/config";
import { clearAudio } from "@/lib/idb";
import { About, Preferences, Stats } from "./profile-about";
import { resetState, setState, useStore } from "@/lib/store";

const row = "flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-[15px]";
const group = "mt-4 mb-1 text-xs font-bold text-mute";

export function Profile() {
  const t = useT();
  const s = useStore();
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const p = t.profile;
  return (
    <Screen footer={<TabBar />}>
      <TopBar back="/notes" title={p.title} right={null} />
      <About />
      <Stats />
      {features.google && (
        <div className={cn(card, "border-brand px-3.5 py-3 text-sm")}>
          <b>{t.home.saveTitle}</b>
          <p className="mt-1 mb-2.5 text-mute">{p.saveText}</p>
          <button type="button" onClick={() => toast(t.common.later)} className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-card bg-white font-bold text-app">
            <b className="text-lg text-google">G</b> {p.google}
          </button>
        </div>
      )}
      {/* На комп'ютері картка ліміту вже є в бічній панелі. */}
      <LimitCard className="my-2 md:hidden" />
      <Link href="/paywall" className={cn(btn.primary, "shrink-0 md:mt-2")}>{p.upgrade}</Link>
      <Preferences />
      <h2 className={group}>{p.general}</h2>
      <button type="button" className={row} onClick={() => setState({ lang: s.lang === "en" ? "uk" : "en" })}>
        <Languages className="size-5 text-brand" /> {p.appLang}
        <span className="ml-auto text-[13px] text-mute">{t.lang[s.lang]}</span>
      </button>
      <div className={row}>
        <Mic className="size-5 text-brand" /> {p.recLang}
        <span className="ml-auto text-right text-[13px] text-mute">{p.recLangValue}</span>
      </div>
      {features.telegram && (
        <button type="button" className={row} onClick={() => toast(t.common.later)}>
          <Send className="size-5 text-brand" /> {p.telegram}
          <span className="ml-auto text-[13px] text-mute">{p.connect}</span>
        </button>
      )}
      <h2 className={group}>{p.privacy}</h2>
      <div className={row}><Check className="size-5 shrink-0 text-brand" /> {p.audioDeleted}</div>
      <div className={row}><Check className="size-5 shrink-0 text-brand" /> {p.local}</div>
      <button type="button" className={cn(row, "text-danger")} onClick={() => setConfirm(true)}>
        <Trash2 className="size-5" /> {p.deleteAll}
      </button>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent showCloseButton={false} className="max-w-[360px]! gap-3 rounded-[24px] bg-card2 p-5">
          <DialogTitle className="text-lg font-extrabold">{p.deleteAll}</DialogTitle>
          <DialogDescription>{p.deleteAsk}</DialogDescription>
          <button
            type="button"
            className={cn(btn.primary, "bg-danger")}
            onClick={() => {
              resetState();
              clearAudio().catch(() => {});
              setConfirm(false);
              toast(p.deleted);
              router.push("/");
            }}
          >
            {p.deleteYes}
          </button>
          <button type="button" className="text-sm text-mute underline" onClick={() => setConfirm(false)}>{t.common.cancel}</button>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
