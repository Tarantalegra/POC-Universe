"use client";
// Репліка по словах, як текст пісні: сказане сіріє, поточне слово підсвічене, натискання перемотує.
import { memo, useMemo } from "react";
import { cn } from "cn";
import type { Line } from "@/lib/types";

// Час початку кожного слова. Якщо його немає (старі нотатки), ділимо тривалість репліки за довжиною слів.
export function wordTimes(line: Line, words: string[]): number[] {
  if (line.w?.length === words.length) return line.w;
  const total = words.reduce((sum, word) => sum + word.length + 1, 0);
  const span = Math.max(line.end - line.start, 0.5);
  let before = 0;
  return words.map((word) => {
    const at = line.start + (span * before) / total;
    before += word.length + 1;
    return at;
  });
}

type Props = {
  words: string[];
  times: number[];
  spoken: number; // скільки слів цієї репліки вже почалося
  current: boolean; // чи саме ця репліка звучить
  onSeek?: (sec: number) => void;
};

export const SpokenText = memo(function SpokenText({ words, times, spoken, current, onSeek }: Props) {
  return (
    <p>
      {words.map((word, i) => (
        <span key={i}>
          <span
            onClick={onSeek ? () => onSeek(times[i]) : undefined}
            aria-current={current && i === spoken - 1 ? "true" : undefined}
            className={cn("rounded transition-colors", onSeek && "cursor-pointer", i < spoken && "text-mute", current && i === spoken - 1 && "bg-brand-dim text-brand")}
          >
            {word}
          </span>{" "}
        </span>
      ))}
    </p>
  );
});

export function useWords(lines: Line[]) {
  return useMemo(
    () =>
      lines.map((line) => {
        const words = line.text.split(/\s+/).filter(Boolean);
        return { words, times: wordTimes(line, words) };
      }),
    [lines],
  );
}
