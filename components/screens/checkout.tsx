"use client";
// Екран оплати: макет, гроші не списуються й картку вводити не треба.
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { btn, iconBtn, Screen } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { planIds, pricing, type PlanId } from "@/config";
import { tpl } from "@/lib/format";
import { limitView, startOfRecording } from "@/lib/limits";
import { getState, setState } from "@/lib/store";

const packs = [...pricing.packs, { id: "offer", min: pricing.firstDay.min, price: pricing.firstDay.price }];

export function Checkout() {
  const item = useSearchParams().get("item") ?? "";
  const router = useRouter();
  const t = useT();
  const toast = useToast();
  const c = t.checkout;
  const p = t.paywall;
  const plan = planIds.find((x) => x === item) as PlanId | undefined;
  const pack = packs.find((x) => x.id === item);
  if (!plan && !pack) return <Screen><p className="p-4 text-center text-mute">{c.title}</p></Screen>;

  const d = pricing.weekly.trialDays;
  const info = plan
    ? {
        title: `${c.plan}: ${p[plan]}`,
        today: plan === "weekly" ? "$0" : plan === "monthly" ? pricing.monthly.first : pricing[plan].price,
        then: {
          weekly: tpl(c.weeklyThen, { d, p: pricing.weekly.price }),
          monthly: tpl(c.monthlyThen, { p: pricing.monthly.then }),
          yearly: tpl(c.yearlyThen, { p: pricing.yearly.price }),
          pro: tpl(c.proThen, { p: pricing.pro.price, h: pricing.pro.hours }),
          lifetime: c.lifetimeThen,
        }[plan],
      }
    : { title: tpl(item === "offer" ? c.offer : c.pack, { m: pack!.min }), today: pack!.price, then: c.packThen };

  const pay = () => {
    if (plan) {
      setState({ plan, paidAt: Date.now(), cancelled: false, paidCycle: 0, paidUsedSec: 0 });
      toast(c.paid);
    } else {
      setState((s) => ({ packSec: s.packSec + pack!.min * 60, ...(item === "offer" ? { offerUsed: true } : {}) }));
      toast(tpl(c.packPaid, { m: pack!.min }));
    }
    // Якщо запис чекав через ліміт, після оплати він іде в обробку; файл довший за залишок - на весь залишок.
    const job = getState().job;
    if (job?.overLimit) {
      const left = limitView(getState(), Date.now()).leftSec;
      setState((cur) => (cur.job ? { ...startOfRecording(cur, Date.now()), job: { ...cur.job, overLimit: false, createdAt: Date.now(), capSec: left + 2 } } : {}));
    }
    router.replace(job ? "/processing" : "/notes");
  };

  return (
    <Screen>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => router.back()} className={iconBtn} aria-label={c.back}><ArrowLeft className="size-5" /></button>
        <h1 className="text-xl font-extrabold">{c.title}</h1>
      </div>
      <div className="panel my-3 px-3.5 py-3">
        <b className="block text-base">{info.title}</b>
        <p className="mt-1 text-sm text-mute">{info.then}</p>
        <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
          <span className="text-sm">{c.dueToday}</span>
          <b className="text-2xl font-extrabold">{info.today}</b>
        </div>
      </div>
      <p className="panel px-3.5 py-2.5 text-[0.8125rem] text-mute">{plan && plan !== "lifetime" ? c.cancel : p.terms}</p>
      <div className="mt-auto pt-4">
        <button type="button" className={btn.primary} onClick={pay}>{c.pay}</button>
        <p className="panel mt-2.5 px-3 py-1.5 text-center text-xs text-mute">{c.mock}</p>
      </div>
    </Screen>
  );
}
