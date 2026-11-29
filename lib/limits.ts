// Порції безкоштовних хвилин (рішення Гліба, 29.11).
// Перший «день» - 24 год від першого запису: 5 хв одразу і ще 10 хв через 5 год, навіть після півночі.
// Далі календарні дні: 5 + 5 через 5 год від першого запису дня, о 00:00 невитрачене згорає;
// якщо 5 год не вміщаються до півночі, таймер веде до 00:00, а там ліміт нового дня.
// Списується фактична тривалість обробленого запису чи файлу.
import { limits } from "@/config";
import type { State } from "./store";

const HOUR = 3600_000;
type Usage = Pick<State, "firstEverAt" | "dayFirstAt" | "usedSec">;

// Період, у межах якого рахуються витрачені хвилини.
const period = (firstEverAt: number | null, at: number) =>
  firstEverAt === null || at - firstEverAt < 24 * HOUR ? "first" : new Date(at).toDateString();

export function limitView(s: Usage, now: number) {
  const isFirstDay = period(s.firstEverAt, now) === "first";
  const plan = isFirstDay ? limits.firstDay : limits.nextDays;
  const started = s.dayFirstAt !== null && period(s.firstEverAt, s.dayFirstAt) === period(s.firstEverAt, now) ? s.dayFirstAt : null;
  const refillAt = started === null ? null : started + limits.refillHours * HOUR;
  const refilled = refillAt !== null && now >= refillAt;
  const totalSec = (plan.nowMin + (refilled ? plan.laterMin : 0)) * 60;
  const leftSec = Math.max(0, totalSec - (started === null ? 0 : s.usedSec));
  const next = isFirstDay ? firstDayNext(s.firstEverAt, now, refillAt, refilled) : dayNext(now, refillAt, refilled);
  return { leftSec, totalSec, laterMin: plan.laterMin, next };
}

export type NextPortion =
  | { kind: "afterFirst"; min: number } // ще не записували, друга порція встигне
  | { kind: "refill"; min: number; ms: number } // таймер до другої порції
  | { kind: "newDay"; min: number; ms: number } // таймер до нового дня
  | { kind: "done" }; // обидві порції видано, далі після півночі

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

// Списує секунди з того періоду, коли зроблено запис; минулий на нинішній не переноситься.
export function charge(s: Usage, seconds: number, recordedAt: number): Partial<State> {
  if (s.dayFirstAt === null || period(s.firstEverAt, s.dayFirstAt) !== period(s.firstEverAt, recordedAt)) return {};
  return { usedSec: s.usedSec + Math.max(0, Math.round(seconds)) };
}

export function startOfRecording(s: State, now: number): Partial<State> {
  const firstEverAt = s.firstEverAt ?? now;
  const started = s.dayFirstAt !== null && period(firstEverAt, s.dayFirstAt) === period(firstEverAt, now);
  return { firstEverAt, ...(started ? {} : { dayFirstAt: now, usedSec: 0 }) };
}
