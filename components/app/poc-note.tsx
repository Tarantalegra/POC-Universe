"use client";
// У PoC ліміти не блокують: пояснюємо це поруч із лімітом. З ?demo=1 вони працюють як у продукті.
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "cn";
import { guard, limits } from "@/config";
import { tpl } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useT } from "./providers";

export function PocNote({ className }: { className?: string }) {
  const t = useT();
  if (useStore().demo) return null;
  const values = { max: guard.maxAudioMin, now: limits.firstDay.nowMin, later: limits.firstDay.laterMin, h: limits.refillHours };
  return (
    <details className={cn("shrink-0 rounded-lg border border-dashed border-brand bg-brand-dim px-3 text-[0.8125rem] open:pb-2", className)}>
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold text-brand">
        <Info className="size-4 shrink-0" /> {t.poc.title}
      </summary>
      <p className="mt-1.5 text-ink">{tpl(t.poc.body, values)}</p>
      <Link href="/paywall" className="mt-1.5 inline-flex min-h-11 items-center font-bold text-brand underline">{t.poc.paywall}</Link>
    </details>
  );
}
