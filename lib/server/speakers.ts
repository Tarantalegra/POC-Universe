// Імена спікерів від моделі: неточні позначаємо «(?)», а «Speaker B», що лишився в тексті, замінюємо на ім'я.
import { text } from "./guard";

export function readSpeakers(value: unknown): Record<string, string> {
  const found: Record<string, string> = {};
  for (const item of Array.isArray(value) ? value.slice(0, 20) : []) {
    const id = text(item?.id, 20).replace(/^(speaker|спікер)\s+/i, "").trim().toUpperCase();
    const name = text(item?.name, 60).replace(/\s*\(\?\)/g, "").trim();
    // «Speaker A» замість імені - це не ім'я.
    if (/^[A-Z0-9]{1,3}$/.test(id) && name && !/^(speaker|спікер)\b/i.test(name)) found[id] = item?.sure === true ? name : `${name} (?)`;
  }
  return found;
}

export function withNames<T>(value: T, names: Record<string, string>): T {
  if (typeof value === "string")
    return value.replace(/(?<![\p{L}])(?:Speaker|Спікер)\s+([A-Z])(?![\p{L}\p{N}])(?:\s*\(\?\))?/gu, (all, id: string) => names[id] ?? all) as T;
  if (Array.isArray(value)) return value.map((x) => withNames(x, names)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withNames(v, names)])) as T;
  return value;
}
