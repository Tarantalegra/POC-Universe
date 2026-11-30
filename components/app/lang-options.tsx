"use client";
// Два варіанти мови: на першому екрані й в аркуші профілю.
import { Check } from "lucide-react";
import { cn } from "cn";
import { en } from "@/i18n/en";

export function LangOptions({ value, onPick }: { value: "en" | "uk" | null; onPick: (lang: "en" | "uk") => void }) {
  return (
    <div className="grid gap-2.5">
      {(["en", "uk"] as const).map((v) => (
        <button
          key={v}
          type="button"
          lang={v}
          aria-pressed={value === v}
          onClick={() => onPick(v)}
          className={cn("flex min-h-16 items-center justify-between gap-3 rounded-card border-[1.5px] px-4 text-left text-lg font-bold", value === v ? "border-brand bg-brand-dim" : "border-line bg-card2")}
        >
          {en.lang[v]}
          {value === v && <Check className="size-5 shrink-0 text-brand" />}
        </button>
      ))}
    </div>
  );
}
