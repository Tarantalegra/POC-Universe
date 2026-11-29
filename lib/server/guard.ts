// Простий захист публічного демо: запити лише з нашої сторінки й обмеження частоти з однієї IP.
// Лічильники живуть у пам'яті одного екземпляра функції, тому це стримування, а не жорстка межа.
import { guard } from "@/config";

export type ErrorCode = "forbidden" | "rate" | "bad_request" | "too_big" | "bad_format" | "no_speech" | "server" | "config";

export const fail = (code: ErrorCode, status: number) => Response.json({ error: code }, { status });

const hits = new Map<string, number[]>();

export function check(request: Request, bucket: keyof typeof guard.perHour): Response | null {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && URL.canParse(origin) && new URL(origin).host !== host) return fail("forbidden", 403);
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 3600_000);
  if (recent.length >= guard.perHour[bucket]) return fail("rate", 429);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return null;
}

export const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
