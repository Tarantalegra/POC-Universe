"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Languages, Mic, Trash2, Volume2 } from "lucide-react";
import { cn } from "cn";
import { btn, card, Screen, Sheet, TopBar } from "@/components/app/kit";
import { LangOptions } from "@/components/app/lang-options";
import { LimitCard } from "@/components/app/limit-card";
import { useT, useToast } from "@/components/app/providers";
import { TabBar } from "@/components/app/shell";
import { TelegramProfile } from "@/components/app/telegram";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { features } from "@/config";
import { clearAudio } from "@/lib/idb";
import { About, Preferences, Stats } from "./profile-about";
import { drop } from "@/lib/sound";
import { resetState, setState, useStore } from "@/lib/store";

const row = "flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-base";
const group = "pt-3 pb-1 text-xs font-bold text-mute";
const panel = "panel mt-4 shrink-0 px-3.5 [&>:last-child]:border-b-0";

export function Profile() {
  const t = useT();
  const s = useStore();
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [picking, setPicking] = useState(false);
  const p = t.profile;
  return (
    <Screen footer={<TabBar />}>
      <TopBar title={p.title} />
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
      <section className={panel}>
      <h2 className={group}>{p.general}</h2>
      <button type="button" className={row} aria-haspopup="dialog" onClick={() => setPicking(true)}>
        <Languages className="size-5 text-brand" /> {p.appLang}
        <span className="ml-auto text-[0.8125rem] text-mute">{t.lang[s.lang]}</span>
      </button>
      <button
        type="button"
        role="switch"
        aria-checked={s.sounds}
        className={row}
        onClick={() => {
          setState({ sounds: !s.sounds });
          drop();
        }}
      >
        <Volume2 className="size-5 text-brand" /> {p.sounds}
        <span aria-hidden="true" className={cn("ml-auto flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors", s.sounds ? "bg-brand" : "bg-line")}>
          <span className={cn("size-6 rounded-full bg-ink transition-transform", s.sounds && "translate-x-5")} />
        </span>
      </button>
      <div className={row}>
        <Mic className="size-5 text-brand" /> {p.recLang}
        <span className="ml-auto text-right text-[0.8125rem] text-mute">{p.recLangValue}</span>
      </div>
      <TelegramProfile />
      </section>
      <section className={panel}>
      <h2 className={group}>{p.privacy}</h2>
      <div className={row}><Check className="size-5 shrink-0 text-brand" /> {p.audioDeleted}</div>
      <div className={row}><Check className="size-5 shrink-0 text-brand" /> {p.local}</div>
      <button type="button" className={cn(row, "text-danger")} onClick={() => setConfirm(true)}>
        <Trash2 className="size-5" /> {p.deleteAll}
      </button>
      </section>
      <Sheet open={picking} onClose={() => setPicking(false)} title={p.appLang}>
        <LangOptions
          value={s.lang}
          onPick={(lang) => {
            setState({ lang, langPicked: true });
            setPicking(false);
          }}
        />
      </Sheet>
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
