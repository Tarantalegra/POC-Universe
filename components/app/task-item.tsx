"use client";
import { cn } from "cn";
import { capitalize } from "@/lib/format";
import { setState, useStore } from "@/lib/store";
import { taskKey } from "@/lib/notes";
import type { ActionItem } from "@/lib/types";
import { card } from "./kit";

export function TaskItem({ noteId, index, item }: { noteId: string; index: number; item: ActionItem }) {
  const key = taskKey(noteId, index);
  const done = useStore().doneTasks.includes(key);
  return (
    <label className={cn(card, "mb-2 flex cursor-pointer items-start gap-2.5 px-3 py-3 text-sm")}>
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 accent-brand"
        checked={done}
        onChange={() => setState((s) => ({ doneTasks: done ? s.doneTasks.filter((k) => k !== key) : [...s.doneTasks, key] }))}
      />
      <span className="grid">
        <b className={cn("text-[15px] font-semibold", done && "text-mute line-through")}>{item.task}</b>
        <span className="text-mute">{[capitalize(item.owner), item.due].filter(Boolean).join(" · ")}</span>
      </span>
    </label>
  );
}
