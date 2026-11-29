// Порції безкоштовних хвилин. Відлік 5 год - від першого запису дня; о 00:00 невитрачене згорає.
// Якщо 5 год не вміщаються до півночі, другої порції сьогодні немає: таймер веде до 00:00,
// а там починається ліміт нового дня (рішення Гліба, 29.11).
// Списання хвилин і захист на сервері - фаза 3.
import { limits } from "@/config";
import type { State } from "./store";

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

export function limitView(s: Pick<State, "firstEverAt" | "dayFirstAt" | "usedSec">, now: number) {
  const isFirstDay = s.firstEverAt === null || sameDay(s.firstEverAt, now);
  const plan = isFirstDay ? limits.firstDay : limits.nextDays;
  const dayFirstAt = s.dayFirstAt !== null && sameDay(s.dayFirstAt, now) ? s.dayFirstAt : null;
  const refillAt = dayFirstAt === null ? null : dayFirstAt + limits.refillHours * 3600_000;
  const refilled = refillAt !== null && now >= refillAt;
  const totalSec = (plan.nowMin + (refilled ? plan.laterMin : 0)) * 60;
  const leftSec = Math.max(0, totalSec - (dayFirstAt === null ? 0 : s.usedSec));
  return { leftSec, totalSec, next: nextPortion(now, refillAt, refilled, plan.laterMin) };
}

export type NextPortion =
  | { kind: "afterFirst"; min: number } // ще не записували, друга порція сьогодні встигне
  | { kind: "refill"; min: number; ms: number } // таймер до другої порції
  | { kind: "newDay"; min: number; ms: number } // таймер до півночі
  | { kind: "done" }; // обидві порції вже видано

function nextPortion(now: number, refillAt: number | null, refilled: boolean, laterMin: number): NextPortion {
  if (refilled) return { kind: "done" };
  const midnight = new Date(now).setHours(24, 0, 0, 0);
  const due = refillAt ?? now + limits.refillHours * 3600_000;
  if (due >= midnight) return { kind: "newDay", min: limits.nextDays.nowMin, ms: midnight - now };
  return refillAt === null ? { kind: "afterFirst", min: laterMin } : { kind: "refill", min: laterMin, ms: refillAt - now };
}

export function startOfRecording(s: State, now: number): Partial<State> {
  const startedToday = s.dayFirstAt !== null && sameDay(s.dayFirstAt, now);
  return { firstEverAt: s.firstEverAt ?? now, ...(startedToday ? {} : { dayFirstAt: now, usedSec: 0 }) };
}
