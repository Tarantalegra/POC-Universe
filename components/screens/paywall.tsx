"use client";
// Пейвол-демо: оплата не списується. Купівля йде через екран оплати (макет).
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "cn";
import { btn, iconBtn, Screen, Tag } from "@/components/app/kit";
import { useNow, useT } from "@/components/app/providers";
import { paid, planIds, pricing, type PlanId } from "@/config";
import { fmtAmount, tpl } from "@/lib/format";
import { firstDayOffer, limitView, startOfRecording } from "@/lib/limits";
import { discardJob } from "@/lib/pipeline";
import { setState, useStore } from "@/lib/store";

export function Paywall() {
  const why = useSearchParams().get("why");
  const router = useRouter();
  const t = useT();
  // Якщо запис зупинив ліміт, після закриття з'являться нотатки з уже записаної частини.
  const s = useStore();
  const now = useNow();
  const job = s.job;
  const longFile = job?.overLimit ? job : null;
  const today = limitView(s, now ?? 0);
  const close = () => {
    // Файл понад ліміт без згоди не обробляємо.
    if (longFile) discardJob();
    router.push(job && !longFile ? "/processing" : "/notes");
  };
  const [plan, setPlan] = useState<PlanId>("monthly");
  const p = t.paywall;
  const d = pricing.weekly.trialDays;
  const limited = why === "limit" || why === "file";
  const offer = limited && now !== null && firstDayOffer(s, now);
  const timeline = [
    [p.today, p.todaySub],
    [p.d2, p.d2Sub],
    [p.d3, p.d3Sub],
  ];
  const plans: Record<PlanId, { sub: string; price: string; note: string }> = {
    weekly: { sub: tpl(p.weeklySub, { d, p: pricing.weekly.price }), price: pricing.weekly.price, note: p.perWeek },
    monthly: { sub: tpl(p.monthlySub, { a: pricing.monthly.first, b: pricing.monthly.then }), price: pricing.monthly.first, note: p.firstMonth },
    yearly: { sub: p.yearlySub, price: pricing.yearly.price, note: p.perYear },
    pro: { sub: tpl(p.proSub, { h: pricing.pro.hours }), price: pricing.pro.price, note: p.perMonth },
    lifetime: { sub: p.lifetimeSub, price: pricing.lifetime.price, note: p.once },
  };
  const rows = [
    [p.minutes, p.minutesFree, p.minutesPaid, tpl(p.minutesPro, { h: paid.proHours })],
    [p.oneRec, p.withinFree, tpl(p.upTo, { h: 2 }), tpl(p.upTo, { h: 2 })],
    [p.extras, p.basic, p.all, p.all],
  ];
  const packs = (
    <section className="panel mb-3 px-3.5 py-3">
      <h2 className="text-base font-extrabold">{p.packsTitle}</h2>
      <p className="mt-0.5 mb-2.5 text-[0.8125rem] text-mute">{p.packsSub}</p>
      <div className="grid grid-cols-2 gap-2">
        {pricing.packs.map((x) => (
          <Link key={x.id} href={`/checkout?item=${x.id}`} className="flex min-h-14 flex-col items-center justify-center rounded-card border border-line bg-card2 px-2 text-center">
            <b>{tpl(p.pack, { m: x.min })}</b>
            <span className="text-sm text-brand">{x.price}</span>
          </Link>
        ))}
      </div>
    </section>
  );
  return (
    <Screen>
      <div className="flex justify-end">
        <button type="button" onClick={close} className={iconBtn} aria-label={t.common.close}><X className="size-5" /></button>
      </div>
      <div className="panel my-2 px-3.5 pt-3 text-center">
        <Tag>{why === "limit" ? p.whyLimit : why === "file" ? p.whyFile : p.why}</Tag>
        <h1 className="mt-2 mb-3 text-[1.6875rem] font-extrabold leading-[1.1] tracking-tight">{p.title}</h1>
      </div>
      {longFile && (
        <div className="mb-3 rounded-card border border-brand bg-brand-dim p-3 text-center text-sm">
          <p>{tpl(p.fileTooLong, { len: fmtAmount(longFile.durationSec, t.common.min), left: fmtAmount(today.leftSec, t.common.min) })}</p>
          {today.leftSec >= 30 && (
            <button
              type="button"
              className={cn(btn.ghost, "mt-2 min-h-11")}
              onClick={() => {
                setState((cur) => (cur.job ? { ...startOfRecording(cur, Date.now()), job: { ...cur.job, overLimit: false, createdAt: Date.now(), capSec: today.leftSec } } : {}));
                router.push("/processing");
              }}
            >
              {tpl(p.processFirst, { left: fmtAmount(today.leftSec, t.common.min) })}
            </button>
          )}
        </div>
      )}
      {offer && (
        <section className="mb-3 rounded-card border border-brand bg-brand-dim px-3.5 py-3 backdrop-blur-md">
          <b className="block">{p.offerTitle}</b>
          <p className="mt-0.5 mb-2 text-sm">{tpl(p.offerText, { m: pricing.firstDay.min, p: pricing.firstDay.price })}</p>
          <Link href="/checkout?item=offer" className={cn(btn.primary, "min-h-11")}>{tpl(p.offerBuy, { p: pricing.firstDay.price })}</Link>
        </section>
      )}
      {limited && packs}
      {plan === "weekly" && (
        <ol className="panel mb-3 px-3.5 pt-3.5 pb-0.5">
          {timeline.map(([title, sub], i) => (
            <li key={title} className="relative flex gap-2.5 pb-3 text-sm">
              {i < timeline.length - 1 && <i className="absolute top-8 bottom-0 left-4 w-0.5 bg-brand-dim" />}
              <span className="grid size-8.5 shrink-0 place-items-center rounded-full bg-brand-dim text-[0.8125rem] font-extrabold text-brand">{i + 1}</span>
              <div>
                <b className="block">{title}</b>
                <span className="text-mute">{sub}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
      {planIds.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={plan === id}
          onClick={() => setPlan(id)}
          className={cn("relative mb-2.5 flex w-full items-center justify-between gap-2.5 rounded-card border-[1.5px] p-3.5 text-left", plan === id ? "border-brand bg-brand-dim backdrop-blur-md" : "border-line bg-card")}
        >
          {id === "monthly" && <span className="absolute -top-2.5 right-3.5 rounded-full bg-brand px-2 py-0.5 text-xs font-extrabold text-on-brand">{p.best}</span>}
          <span>
            <b className="block">{p[id]}</b>
            <span className="text-[0.8125rem] text-mute">{plans[id].sub}</span>
          </span>
          <span className="text-right">
            <b className="block whitespace-nowrap text-base font-extrabold">{plans[id].price}</b>
            <span className="text-xs text-mute">{plans[id].note}</span>
          </span>
        </button>
      ))}
      <section className="panel mb-3 px-3.5 py-3">
        <h2 className="text-base font-extrabold">{p.limitTitle}</h2>
        <p className="mt-1 text-[0.8125rem] text-mute">{tpl(p.limitText, { h: paid.proHours })}</p>
      </section>
      {!limited && packs}
      <div className="panel mb-2 shrink-0 px-3.5 py-2">
        <table className="w-full text-left text-[0.8125rem]">
          <thead className="text-xs text-mute">
            <tr>
              <th />
              <th className="px-1.5 py-1">{p.free}</th>
              <th className="px-1.5 py-1">{p.paidCol}</th>
              <th className="py-1">{p.proCol}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, a, b, c]) => (
              <tr key={name} className="align-top">
                <td className="py-1 pr-1.5">{name}</td>
                <td className="px-1.5 py-1">{a}</td>
                <td className="px-1.5 py-1 font-bold text-brand">{b}</td>
                <td className="py-1 font-bold text-brand">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="px-1 text-center text-xs text-mute">{p.terms}</p>
      <div className="mt-auto pt-3">
        <Link href={`/checkout?item=${plan}`} className={btn.primary}>
          {plan === "weekly" ? tpl(p.start, { d }) : p.cont}
        </Link>
        <p className="panel mt-2.5 px-3 py-1.5 text-center text-xs text-mute">{p.demo}</p>
      </div>
    </Screen>
  );
}
