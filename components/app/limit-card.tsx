"use client";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";
import { limits } from "@/config";
import { fmtAmount, fmtCountdown, tpl } from "@/lib/format";
import { limitView } from "@/lib/limits";
import { useStore } from "@/lib/store";
import { card } from "./kit";
import { useNow, useT } from "./providers";

export function LimitCard({ className, compact }: { className?: string; compact?: boolean }) {
  const t = useT();
  const s = useStore();
  const now = useNow();
  const v = limitView(s, now ?? 0);
  const mins = fmtAmount(v.leftSec, t.common.min);
  const next = v.next;
  // У прототипі лімітів немає; лічильник видно лише з ?demo=1.
  if (!s.demo) return null;
  const head = <b className="text-base">{tpl(t.limit.freeNow, { m: mins })}</b>;
  const later = (
      <span className="text-mute">
        {compact ? "" : " · "}
        {next.kind === "done" ? (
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
  const rest = (
    <>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-dim">
        <div className="h-full rounded-full bg-brand" style={{ width: `${(v.leftSec / v.totalSec) * 100}%` }} />
      </div>
      <p className="mt-1.5 text-mute">{v.leftSec ? tpl(t.limit.thisRec, { m: mins }) : t.limit.none}</p>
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
