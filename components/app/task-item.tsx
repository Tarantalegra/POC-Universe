"use client";
import { Pencil } from "lucide-react";
import { cn } from "cn";
import { drop } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { dueLabel, ownerLabel, toggleTask, type TaskRow } from "@/lib/tasks";
import { card } from "./kit";
import { useT } from "./providers";

// Прапорець відмічає виконання; натискання на текст відкриває місце в записі; олівець - правки.
export function TaskItem({ row, from, overdue, onOpen, onEdit }: { row: TaskRow; from?: string; overdue?: boolean; onOpen?: () => void; onEdit?: () => void }) {
  const t = useT();
  const s = useStore();
  const meta = [ownerLabel(row, s, t), dueLabel(row.item, s.lang)];
  // Зі сховища, а не з row: рядок, що саме зникає зі списку, ще показує галочку.
  const done = s.doneTasks.includes(row.key);
  const body = (
    <>
      <b className={cn("text-base font-semibold break-words", done && "text-mute line-through")}>{row.item.task}</b>
      {meta.some(Boolean) && (
        <span className="text-mute">
          {meta[0]}
          {meta[0] && meta[1] ? " · " : ""}
          <span className={cn(overdue && "font-semibold text-danger")}>{meta[1]}</span>
        </span>
      )}
      {from && <span className="text-xs text-mute">{from}</span>}
    </>
  );
  return (
    <div className={cn(card, "mb-2 flex items-start gap-2.5 px-3 py-3 text-sm")}>
      <label className="-m-3 -mt-2.5 grid size-11 shrink-0 cursor-pointer place-items-center">
        <input type="checkbox" aria-label={row.item.task} className="check" checked={done} onChange={() => {
            if (!done) drop();
            toggleTask(row.key);
          }} />
      </label>
      {onOpen ? (
        <button type="button" className="grid min-w-0 flex-1 text-left" onClick={onOpen}>{body}</button>
      ) : (
        <span className="grid min-w-0 flex-1">{body}</span>
      )}
      {onEdit && (
        <button type="button" className="-m-3 -mt-3 grid size-11 shrink-0 place-items-center text-mute" aria-label={`${t.tasks.edit}: ${row.item.task}`} onClick={onEdit}>
          <Pencil className="size-4" />
        </button>
      )}
    </div>
  );
}
