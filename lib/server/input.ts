// Перевірка даних, що прийшли з браузера.
import { dictionary } from "@/config";
import { splitLine } from "@/lib/split";
import type { Line } from "@/lib/types";
import { text } from "./guard";

export function readLines(value: unknown): Line[] {
  if (!Array.isArray(value)) return [];
  const lines: Line[] = [];
  let size = 0;
  // Межі з запасом на 2 години розмови.
  for (const item of value.slice(0, 8000)) {
    // Одна репліка монологу може тривати весь запис, тож обмежуємо лише загальний обсяг.
    const line = { speaker: text(item?.speaker, 8) || "A", start: Number(item?.start) || 0, end: Number(item?.end) || 0, text: text(item?.text, 200_000) };
    size += line.text.length;
    if (size > 300_000) break;
    // Давні нотатки з довгою реплікою ділимо тут, щоб хід розмови мав часи.
    if (line.text) lines.push(...splitLine(line));
  }
  return lines;
}

// Словник приходить списком або тим самим списком рядком JSON (з форми).
export function readTerms(value: unknown): string[] {
  let list = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.slice(0, dictionary.maxTerms).map((x) => text(x, dictionary.maxLength).trim()).filter((x) => x && x.split(/\s+/).length <= 6);
}

export function readNames(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).slice(0, 20).map(([k, v]) => [k.slice(0, 8), text(v, 60)]));
}
