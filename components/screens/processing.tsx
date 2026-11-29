"use client";
// Фаза 1: кроки проходять самі й відкривають приклад. Справжня обробка - фаза 2.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { card, Screen } from "@/components/app/kit";
import { useT } from "@/components/app/providers";
import { exampleNote } from "@/lib/notes";

export function Processing() {
  const t = useT();
  const router = useRouter();
  const steps = t.processing.steps;
  const [tick, setTick] = useState(0);
  const total = steps.length * 4;

  useEffect(() => {
    if (tick >= total) {
      const id = setTimeout(() => router.replace(`/notes/${exampleNote.id}`), 500);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setTick((n) => n + 1), 150);
    return () => clearTimeout(id);
  }, [tick, total, router]);

  return (
    <Screen>
      <h1 className="mt-4 text-[29px] font-extrabold leading-[1.08] tracking-tight">{t.processing.title}</h1>
      <ol className={cn(card, "mt-6 mb-3 grid gap-3.5 p-4")}>
        {steps.map((step, i) => {
          const pct = Math.max(0, Math.min(4, tick - i * 4)) * 25;
          return (
            <li key={step} className="grid grid-cols-[1fr_auto] gap-x-2.5 gap-y-1.5 text-[15px]">
              <b className="font-semibold">{step}</b>
              <span className="text-sm tabular-nums text-mute">{pct}%</span>
              <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-brand-dim">
                <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-center text-xs text-mute">{t.processing.leave}</p>
      <p className="mt-2 text-center text-xs text-mute">{t.processing.preview}</p>
    </Screen>
  );
}
