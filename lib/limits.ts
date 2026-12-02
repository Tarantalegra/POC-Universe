// Хвилини варіанта Б (рішення Гліба, 02.12).
// Безкоштовно: перший «день» - 24 год від першого запису: 5 хв одразу і ще 10 хв через 5 год.
// Далі календарні дні: 5 + 5 через 5 год від першого запису дня, о 00:00 невитрачене згорає.
// Банк: +5 хв за щоденний вхід (стеля 60 хв); 3-й і 4-й день без входу знімають по 10 хв.
// Платний план: 20 год на 30 днів (10 год від дня оплати + 10 год з 16-го дня, невикористане переноситься); Pro - 100 год.
// Пакети хвилин лежать окремо й спалюються, лише коли план чи безкоштовні хвилини скінчились.
// Списується фактична тривалість обробленого запису чи файлу.
import { limits, paid } from "@/config";
import type { State } from "./store";

const HOUR = 3600_000;
const DAY = 24 * HOUR;
type Usage = Pick<State, "firstEverAt" | "dayFirstAt" | "usedSec" | "plan" | "paidAt" | "cancelled" | "paidCycle" | "paidUsedSec" | "bankSec" | "packSec" | "visitDay">;

// Період, у межах якого рахуються витрачені безкоштовні хвилини.
const period = (firstEverAt: number | null, at: number) =>
  firstEverAt === null || at - firstEverAt < 24 * HOUR ? "first" : new Date(at).toDateString();

// Платний цикл: 30 днів від оплати. null - плану нема або він скасований і вже скінчився.
export function paidCycle(s: Usage, at: number) {
  if (!s.plan || s.paidAt === null) return null;
  const idx = Math.max(0, Math.floor((at - s.paidAt) / (paid.cycleDays * DAY)));
  if (s.cancelled && s.plan !== "lifetime" && idx > 0) return null;
  const start = s.paidAt + idx * paid.cycleDays * DAY;
  const second = start + paid.secondHalfDay * DAY;
  const pro = s.plan === "pro";
  const allowedSec = (pro ? paid.proHours : paid.firstHalfHours + (at >= second ? paid.secondHalfHours : 0)) * 3600;
  return { idx, start, second, end: start + paid.cycleDays * DAY, pro, allowedSec, usedSec: s.paidCycle === idx ? s.paidUsedSec : 0 };
}

export type NextPortion =
  | { kind: "afterFirst"; min: number } // ще не записували, друга порція встигне
  | { kind: "refill"; min: number; ms: number } // таймер до другої порції
  | { kind: "newDay"; min: number; ms: number } // таймер до нового дня
  | { kind: "done" } // обидві порції видано, далі після півночі
  | { kind: "half2"; hours: number; at: number } // платний план: наступні години з 16-го дня
  | { kind: "renew"; at: number }; // платний план: новий цикл

export function limitView(s: Usage, now: number) {
  const cycle = paidCycle(s, now);
  if (cycle) {
    const leftSec = Math.max(0, cycle.allowedSec - cycle.usedSec) + s.packSec;
    const next: NextPortion = !cycle.pro && now < cycle.second ? { kind: "half2", hours: paid.secondHalfHours, at: cycle.second } : { kind: "renew", at: cycle.end };
    return { kind: cycle.pro ? ("pro" as const) : ("paid" as const), leftSec, totalSec: cycle.allowedSec, planLeftSec: Math.max(0, cycle.allowedSec - cycle.usedSec), bankSec: 0, packSec: s.packSec, laterMin: 0, next };
  }
  const isFirstDay = period(s.firstEverAt, now) === "first";
  const plan = isFirstDay ? limits.firstDay : limits.nextDays;
  const started = s.dayFirstAt !== null && period(s.firstEverAt, s.dayFirstAt) === period(s.firstEverAt, now) ? s.dayFirstAt : null;
  const refillAt = started === null ? null : started + limits.refillHours * HOUR;
  const refilled = refillAt !== null && now >= refillAt;
  const totalSec = (plan.nowMin + (refilled ? plan.laterMin : 0)) * 60;
  const portionLeft = Math.max(0, totalSec - (started === null ? 0 : s.usedSec));
  const next = isFirstDay ? firstDayNext(s.firstEverAt, now, refillAt, refilled) : dayNext(now, refillAt, refilled);
  return { kind: "free" as const, leftSec: portionLeft + s.bankSec + s.packSec, totalSec, planLeftSec: portionLeft, bankSec: s.bankSec, packSec: s.packSec, laterMin: plan.laterMin, next };
}

function firstDayNext(firstEverAt: number | null, now: number, refillAt: number | null, refilled: boolean): NextPortion {
  const min = limits.firstDay.laterMin;
  if (firstEverAt === null) return { kind: "afterFirst", min };
  if (!refilled && refillAt !== null) return { kind: "refill", min, ms: refillAt - now };
  return { kind: "newDay", min: limits.nextDays.nowMin, ms: firstEverAt + 24 * HOUR - now };
}

function dayNext(now: number, refillAt: number | null, refilled: boolean): NextPortion {
  if (refilled) return { kind: "done" };
  const min = limits.nextDays.laterMin;
  const midnight = new Date(now).setHours(24, 0, 0, 0);
  const due = refillAt ?? now + limits.refillHours * HOUR;
  if (due >= midnight) return { kind: "newDay", min: limits.nextDays.nowMin, ms: midnight - now };
  return refillAt === null ? { kind: "afterFirst", min } : { kind: "refill", min, ms: refillAt - now };
}

// Те, що перевищило порцію, береться з банку, а потім із пакетів.
function overflow(s: Usage, over: number): Partial<State> {
  const fromBank = Math.min(s.bankSec, over);
  return { bankSec: s.bankSec - fromBank, packSec: Math.max(0, s.packSec - (over - fromBank)) };
}

// Списує секунди з того періоду, коли зроблено запис; минулий на нинішній не переноситься.
export function charge(s: Usage, seconds: number, recordedAt: number): Partial<State> {
  const sec = Math.max(0, Math.round(seconds));
  const cycle = paidCycle(s, recordedAt);
  if (cycle) {
    const over = Math.max(0, sec - Math.max(0, cycle.allowedSec - cycle.usedSec));
    return { paidCycle: cycle.idx, paidUsedSec: cycle.usedSec + sec, packSec: Math.max(0, s.packSec - over) };
  }
  if (s.dayFirstAt === null || period(s.firstEverAt, s.dayFirstAt) !== period(s.firstEverAt, recordedAt)) return {};
  const room = limitView(s, recordedAt).planLeftSec;
  return { usedSec: s.usedSec + sec, ...overflow(s, Math.max(0, sec - room)) };
}

export function startOfRecording(s: State, now: number): Partial<State> {
  const firstEverAt = s.firstEverAt ?? now;
  const started = s.dayFirstAt !== null && period(firstEverAt, s.dayFirstAt) === period(firstEverAt, now);
  return { firstEverAt, ...(started ? {} : { dayFirstAt: now, usedSec: 0 }) };
}

const dayKey = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Щоденний вхід: +5 хв у банк. Пропущені дні (3-й і 4-й) спершу знімають своє.
export function visit(s: Pick<State, "visitDay" | "bankSec">, now: number): Partial<State> {
  const day = dayKey(now);
  if (s.visitDay === day) return {};
  if (!s.visitDay) return { visitDay: day };
  const missed = Math.round((Date.parse(day) - Date.parse(s.visitDay)) / DAY) - 1;
  const penalty = ((missed >= 3 ? 1 : 0) + (missed >= 4 ? 1 : 0)) * limits.missPenaltyMin * 60;
  const bankSec = Math.min(limits.bankMaxMin * 60, Math.max(0, s.bankSec - penalty) + limits.loginBonusMin * 60);
  return { visitDay: day, bankSec };
}

// Чи ще діє вхідна пропозиція першого дня (разова, лише для тих, у кого скінчились безкоштовні хвилини).
export const firstDayOffer = (s: Pick<State, "firstEverAt" | "offerUsed">, now: number) =>
  !s.offerUsed && s.firstEverAt !== null && now - s.firstEverAt < DAY;
