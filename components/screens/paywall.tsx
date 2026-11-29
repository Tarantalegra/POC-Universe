"use client";
// Пейвол-демо: оплата не списується.
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "cn";
import { btn, iconBtn, Screen, Tag } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { limits, pricing } from "@/config";
import { tpl } from "@/lib/format";
import { useStore } from "@/lib/store";

export function Paywall() {
  const limitReached = useSearchParams().get("why") === "limit";
  const t = useT();
  const toast = useToast();
  // Якщо запис зупинив ліміт, після закриття з'являться нотатки з уже записаної частини.
  const hasJob = useStore().job !== null;
  const [plan, setPlan] = useState<"yearly" | "monthly">("yearly");
  const p = t.paywall;
  const d = pricing.trialDays;
  const free = limits.nextDays;
  const timeline = [
    [p.today, p.todaySub],
    [p.d2, p.d2Sub],
    [p.d3, p.d3Sub],
  ];
  const plans = [
    { id: "yearly" as const, name: p.yearly, sub: tpl(p.yearlySub, { d, p: pricing.yearly.perYear }), price: pricing.yearly.perWeek + p.perWeek },
    { id: "monthly" as const, name: p.monthly, sub: p.monthlySub, price: pricing.monthly.perMonth + p.perMonth },
  ];
  const rows = [
    [p.minutes, tpl(p.minutesFree, { a: free.nowMin, b: free.laterMin }), p.unlimited],
    [p.oneRec, tpl(p.upToMin, { m: free.nowMin }), tpl(p.upToH, { h: pricing.proMaxHours })],
    [p.extras, p.basic, "✓"],
  ];
  return (
    <Screen>
      <div className="flex justify-end">
        <Link href={hasJob ? "/processing" : "/notes"} className={iconBtn} aria-label={t.common.close}><X className="size-5" /></Link>
      </div>
      <div className="text-center">
        <Tag>{limitReached ? p.whyLimit : p.why}</Tag>
        <h1 className="mt-2 mb-3 text-[27px] font-extrabold leading-[1.1] tracking-tight">{p.title}</h1>
      </div>
      <ol className="mb-3">
        {timeline.map(([title, sub], i) => (
          <li key={title} className="relative flex gap-2.5 pb-3 text-sm">
            {i < timeline.length - 1 && <i className="absolute top-8 bottom-0 left-4 w-0.5 bg-brand-dim" />}
            <span className="grid size-8.5 shrink-0 place-items-center rounded-full bg-brand-dim text-[13px] font-extrabold text-brand">{i + 1}</span>
            <div>
              <b className="block">{title}</b>
              <span className="text-mute">{sub}</span>
            </div>
          </li>
        ))}
      </ol>
      {plans.map((x) => (
        <button
          key={x.id}
          type="button"
          aria-pressed={plan === x.id}
          onClick={() => setPlan(x.id)}
          className={cn("relative mb-2.5 flex w-full items-center justify-between gap-2.5 rounded-card border-[1.5px] p-3.5 text-left", plan === x.id ? "border-brand bg-brand-dim" : "border-line bg-card")}
        >
          {x.id === "yearly" && <span className="absolute -top-2.5 right-3.5 rounded-full bg-brand px-2 py-0.5 text-[11px] font-extrabold text-on-brand">{p.best}</span>}
          <span>
            <b className="block">{x.name}</b>
            <span className="text-[13px] text-mute">{x.sub}</span>
          </span>
          <span className="whitespace-nowrap text-[15px] font-extrabold">{x.price}</span>
        </button>
      ))}
      <table className="my-2 w-full text-left text-sm">
        <thead className="text-xs text-mute">
          <tr>
            <th />
            <th className="px-2 py-1">{p.free}</th>
            <th className="py-1">{p.proCol}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, a, b]) => (
            <tr key={name}>
              <td className="py-1 pr-2">{name}</td>
              <td className="px-2 py-1">{a}</td>
              <td className="py-1 font-bold text-brand">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-auto pt-2">
        <button type="button" className={btn.primary} onClick={() => toast(p.paid)}>
          {plan === "yearly" ? tpl(p.start, { d }) : t.common.cont}
        </button>
        <p className="mt-2.5 text-center text-xs text-mute">{p.demo}</p>
      </div>
    </Screen>
  );
}
