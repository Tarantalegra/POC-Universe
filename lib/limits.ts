// Порції безкоштовних хвилин. Відлік 5 год - від першого запису дня; о 00:00 невитрачене згорає.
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
  return { leftSec, totalSec, laterMin: plan.laterMin, refilled, msToRefill: refillAt !== null && !refilled ? refillAt - now : null };
}

export function startOfRecording(s: State, now: number): Partial<State> {
  const startedToday = s.dayFirstAt !== null && sameDay(s.dayFirstAt, now);
  return { firstEverAt: s.firstEverAt ?? now, ...(startedToday ? {} : { dayFirstAt: now, usedSec: 0 }) };
}
