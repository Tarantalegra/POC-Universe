"use client";
// Профіль: підписка (скасування у 2 кліки) і попередження про хвилини, що згорять.
import { useState } from "react";
import Link from "next/link";
import { Bell, Mail, Send } from "lucide-react";
import { cn } from "cn";
import { btn } from "@/components/app/kit";
import { useNow, useT, useToast } from "@/components/app/providers";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { limits } from "@/config";
import { fmtDate, tpl } from "@/lib/format";
import { limitView, paidCycle } from "@/lib/limits";
import { setState, useStore } from "@/lib/store";

const row = "flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-base";

function Switch({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={cn("ml-auto flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors", on ? "bg-brand" : "bg-line")}>
      <span className={cn("size-6 rounded-full bg-ink transition-transform", on && "translate-x-5")} />
    </span>
  );
}

export function Subscription() {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const now = useNow() ?? 0;
  const [ask, setAsk] = useState(false);
  const p = t.profile;
  const cycle = paidCycle(s, now);
  const day = (at: number) => fmtDate(new Date(at).toISOString(), s.lang);
  const name = s.plan ? t.paywall[s.plan] : "";
  const status = !s.plan || !cycle
    ? p.planFree
    : s.plan === "lifetime"
      ? `${tpl(p.planOn, { n: name })} · ${p.lifetimeOn}`
      : s.cancelled
        ? `${tpl(p.planOn, { n: name })} · ${tpl(p.cancelledOn, { d: day(cycle.end) })}`
        : `${tpl(p.planOn, { n: name })} · ${tpl(p.renewOn, { d: day(cycle.end) })}`;
  const left = Math.round(limitView(s, now).planLeftSec / 60);
  return (
    <>
      <section className="panel mt-4 shrink-0 px-3.5 py-3 text-sm">
        <h2 className="text-xs font-bold text-mute">{p.subscription}</h2>
        <p className="mt-1.5 text-base font-bold">{status}</p>
        <div className="mt-3 grid gap-2">
          <Link href="/paywall" className={btn.primary}>{p.manage}</Link>
          {cycle && s.plan !== "lifetime" && !s.cancelled && (
            <button type="button" className={cn(btn.ghost, "min-h-11")} onClick={() => setAsk(true)}>{p.cancel}</button>
          )}
        </div>
      </section>
      <section className="panel mt-4 shrink-0 px-3.5 [&>:last-child]:border-b-0">
        <h2 className="pt-3 pb-1 text-xs font-bold text-mute">{p.notify}</h2>
        {(
          [
            ["telegram", p.notifyTg, Send, !s.telegram],
            ["email", p.notifyEmail, Mail, false],
          ] as const
        ).map(([key, label, Icon, off]) => (
          <button
            key={key}
            type="button"
            role="switch"
            aria-checked={s.notify[key]}
            className={row}
            onClick={() => (off ? toast(p.notifyTgOff) : setState({ notify: { ...s.notify, [key]: !s.notify[key] } }))}
          >
            <Icon className="size-5 shrink-0 text-brand" /> {label}
            <Switch on={s.notify[key] && !off} />
          </button>
        ))}
        <div className="flex gap-3 py-3 text-[0.8125rem] text-mute">
          <Bell className="mt-0.5 size-4 shrink-0 text-brand" />
          <span>
            {tpl(p.notifyHint, { m: limits.warnBeforeMin })} {tpl(p.notifyExample, { m: Math.max(left, limits.warnBeforeMin) })}
          </span>
        </div>
      </section>
      <Dialog open={ask} onOpenChange={setAsk}>
        <DialogContent showCloseButton={false} className="max-w-[360px]! gap-3 rounded-[24px] bg-card2 p-5">
          <DialogTitle className="text-[1.3125rem] font-extrabold leading-tight">{p.cancel}</DialogTitle>
          <DialogDescription>{p.cancelAsk}</DialogDescription>
          <button
            type="button"
            className={btn.primary}
            onClick={() => {
              setState({ cancelled: true });
              setAsk(false);
              toast(p.cancelled);
            }}
          >
            {p.cancelYes}
          </button>
          <button type="button" className={btn.ghost} onClick={() => setAsk(false)}>{p.keep}</button>
        </DialogContent>
      </Dialog>
    </>
  );
}
