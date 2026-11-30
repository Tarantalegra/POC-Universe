"use client";
// Аркуш завдання: нове або наявне (row).
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { ownerLabel, removeTask, saveTask, type TaskRow } from "@/lib/tasks";
import { UNDO_MS } from "@/lib/trash";
import { btn, field, Sheet } from "./kit";
import { useT, useToast } from "./providers";

const label = "grid gap-1 text-[0.8125rem] font-semibold text-mute";

function Form({ row, onClose }: { row: TaskRow | null; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [task, setTask] = useState(row?.item.task ?? "");
  const [owner, setOwner] = useState(row ? ownerLabel(row, s, t) : "");
  const [dueDate, setDueDate] = useState(row?.item.dueDate ?? "");
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!task.trim()) return;
        saveTask(row, { task: task.trim(), owner: owner.trim(), dueDate });
        onClose();
      }}
    >
      <label className={label}>
        {t.tasks.text}
        <textarea aria-label={t.tasks.text} className={`${field} resize-none`} rows={3} maxLength={500} required value={task} onChange={(e) => setTask(e.target.value)} />
      </label>
      <label className={label}>
        {t.tasks.owner}
        <input className={field} maxLength={100} value={owner} onChange={(e) => setOwner(e.target.value)} />
      </label>
      <label className={label}>
        {t.tasks.date}
        <input type="date" className={`${field} min-h-11 scheme-dark`} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </label>
      <button type="submit" className={btn.primary}>{t.common.save}</button>
      {row && (
        <button
          type="button"
          className="flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-danger"
          onClick={() => {
            const undo = removeTask(row);
            onClose();
            toast(t.tasks.removed, { label: t.note.undo, run: undo, ms: UNDO_MS });
          }}
        >
          <Trash2 className="size-4" /> {t.tasks.remove}
        </button>
      )}
    </form>
  );
}

// target: undefined - закрито, null - нове завдання.
export function TaskEditor({ target, onClose }: { target: TaskRow | null | undefined; onClose: () => void }) {
  const t = useT();
  // Пам'ятаємо останнє, щоб аркуш не порожнів під час закриття; лічильник дає чисту форму.
  // Порівнюємо за ключем: сам рядок на кожному рендері новий.
  const [last, setLast] = useState<{ key: string; row: TaskRow | null; n: number }>({ key: "", row: null, n: 0 });
  const open = target !== undefined;
  const key = target === undefined ? "" : (target?.key ?? "new");
  if (key !== last.key) setLast(open ? { key, row: target, n: last.n + 1 } : { ...last, key });
  return (
    <Sheet open={open} onClose={onClose} title={last.row ? t.tasks.edit : t.tasks.add}>
      <Form key={last.n} row={last.row} onClose={onClose} />
    </Sheet>
  );
}
