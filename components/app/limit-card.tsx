"use client";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";
import { limits } from "@/config";
import { fmtAmount, fmtCountdown, fmtDate, tpl } from "@/lib/format";
import { limitView } from "@/lib/limits";
import { useStore } from "@/lib/store";
import { card } from "./kit";
import { useNow, useT } from "./providers";

export function LimitCard({ className, compact }: { className?: string; compact?: boolean }) {
  const t = useT();
  const s = useStore();
  const now = useNow();
  const v = limitView(s, now ?? 0);
  // Години для платного плану, хвилини для безкоштовного й пакетів.
  const amount = (sec: number) => (sec >= 3600 ? `${(sec / 3600).toFixed(1).replace(/\.0$/, "")} ${t.common.hour}` : fmtAmount(sec, t.common.min));
  const mins = amount(v.leftSec);
  const next = v.next;
  const day = (at: number) => fmtDate(new Date(at).toISOString(), s.lang);
  // У прототипі лімітів немає; лічильник видно лише з ?demo=1.
  if (!s.demo) return null;
  const paid = v.kind !== "free";
  const head = <b className="text-base">{paid ? tpl(t.limit.paidLeft, { m: amount(v.planLeftSec), t: amount(v.totalSec) }) : tpl(t.limit.freeNow, { m: mins })}</b>;
  const later = (
    <span className="text-mute">
      {compact ? "" : " · "}
      {next.kind === "half2" ? (
        tpl(t.limit.half2, { h: next.hours, d: day(next.at) })
      ) : next.kind === "renew" ? (
        tpl(t.limit.renew, { d: day(next.at) })
      ) : next.kind === "done" ? (
        t.limit.midnight
      ) : next.kind === "afterFirst" ? (
        tpl(t.limit.laterBefore, { m: next.min, h: limits.refillHours })
      ) : (
        <>
          {tpl(next.kind === "refill" ? t.limit.laterIn : t.limit.newDayIn, { m: next.min })}{" "}
          <span className="whitespace-nowrap font-semibold tabular-nums text-brand">{fmtCountdown(next.ms)}</span>
        </>
      )}
    </span>
  );
  const total = Math.max(v.totalSec, 1);
  const rest = (
    <>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-dim">
        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, ((v.planLeftSec + v.bankSec) / total) * 100)}%` }} />
      </div>
      {(v.bankSec > 0 || v.packSec > 0) && (
        <p className="mt-1.5 text-mute">
          {v.bankSec > 0 && tpl(t.limit.bank, { m: amount(v.bankSec) })}
          {v.bankSec > 0 && v.packSec > 0 && " · "}
          {v.packSec > 0 && tpl(t.limit.packs, { m: amount(v.packSec) })}
        </p>
      )}
      <p className="mt-1.5 text-mute">{v.leftSec ? tpl(t.limit.thisRec, { m: mins }) : paid ? t.limit.nonePaid : t.limit.none}</p>
      <Link href="/paywall?why=limit" className="mt-1.5 inline-block min-h-6 font-semibold text-brand underline">{t.limit.more}</Link>
    </>
  );
  if (compact)
    return (
      <details className={cn(card, "group shrink-0 px-3.5 text-sm", className)}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
          {head}
          <ChevronDown className="size-4 shrink-0 text-mute transition-transform group-open:rotate-180" />
        </summary>
        <div className="pb-3">
          {later}
          {rest}
        </div>
      </details>
    );
  return (
    <div className={cn(card, "shrink-0 px-3.5 py-3 text-sm", className)}>
      {head}
      {later}
      {rest}
    </div>
  );
}
