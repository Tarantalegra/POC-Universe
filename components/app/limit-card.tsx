"use client";
import { cn } from "cn";
import { limits } from "@/config";
import { fmtCountdown, fmtTime, tpl } from "@/lib/format";
import { limitView } from "@/lib/limits";
import { useStore } from "@/lib/store";
import { card } from "./kit";
import { useNow, useT } from "./providers";

export function LimitCard({ className }: { className?: string }) {
  const t = useT();
  const s = useStore();
  const now = useNow();
  const v = limitView(s, now ?? 0);
  // Неповні хвилини показуємо з секундами, щоб було видно списання.
  const mins = v.leftSec % 60 ? fmtTime(v.leftSec) : v.leftSec / 60;
  const next = v.next;
  return (
    <div className={cn(card, "shrink-0 px-3.5 py-3 text-sm", className)}>
      <b className="text-[15px]">{tpl(t.limit.freeNow, { m: mins })}</b>
      <span className="text-mute">
        {" · "}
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
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-dim">
        <div className="h-full rounded-full bg-brand" style={{ width: `${(v.leftSec / v.totalSec) * 100}%` }} />
      </div>
      <p className="mt-1.5 text-mute">{v.leftSec ? tpl(t.limit.thisRec, { m: mins }) : t.limit.none}</p>
    </div>
  );
}
