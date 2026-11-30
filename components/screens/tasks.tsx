"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { cn } from "cn";
import { btn, Pills, Screen, TopBar } from "@/components/app/kit";
import { listItem } from "@/components/app/motion";
import { useNow, useT } from "@/components/app/providers";
import { TabBar } from "@/components/app/shell";
import { TaskEditor } from "@/components/app/task-editor";
import { TaskItem } from "@/components/app/task-item";
import { fmtTime, tpl } from "@/lib/format";
import { useStore } from "@/lib/store";
import { isMine, isOverdue, localDate, openTaskCount, setFocus, taskRows, type TaskRow } from "@/lib/tasks";

type Filter = "open" | "overdue" | "done";

export function Tasks() {
  const t = useT();
  const s = useStore();
  const router = useRouter();
  const now = useNow();
  const [filter, setFilter] = useState<Filter>("open");
  const [mine, setMine] = useState(false);
  const [editing, setEditing] = useState<string | null>();
  const today = now === null ? "" : localDate(now);
  const all = taskRows(s);
  const rows = all
    .filter((r) => (filter === "done" ? r.done : filter === "overdue" ? isOverdue(r, today) : !r.done))
    .filter((r) => !mine || isMine(r, s, t))
    // Спершу найближчий строк, завдання без дати - в кінці.
    .sort((a, b) => (a.item.dueDate ?? "9999").localeCompare(b.item.dueDate ?? "9999") || (b.note?.createdAt ?? "9999").localeCompare(a.note?.createdAt ?? "9999"));
  const editRow = editing ? all.find((r) => r.key === editing) : undefined;
  const open = (r: TaskRow) => {
    if (!r.note) return setEditing(r.key);
    if (r.item.at !== undefined) setFocus(r.note.id, r.item.at);
    router.push(`/notes/${r.note.id}`);
  };
  return (
    <Screen footer={<TabBar />}>
      <TopBar title={t.tasks.title} />
      <p className="panel mb-2.5 self-start px-3 py-1.5 text-[0.8125rem] text-mute">{tpl(t.tasks.meta, { n: openTaskCount(s) })}</p>
      <div className="no-bar -mx-[18px] mb-1 flex shrink-0 items-center gap-1.5 overflow-x-auto px-[18px] py-1">
        <Pills className="shrink-0 flex-nowrap" value={filter} onChange={setFilter} options={(["open", "overdue", "done"] as const).map((v) => ({ value: v, label: t.tasks[v] }))} />
        <button type="button" aria-pressed={mine} onClick={() => setMine(!mine)} className={cn("min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors", mine ? "border-brand bg-brand text-on-brand" : "border-line bg-card")}>
          {t.tasks.mine}
        </button>
      </div>
      {mine && !s.profile.name.trim() && <p className="panel mb-2 px-3 py-2 text-xs text-mute">{t.tasks.needName}</p>}
      <button type="button" className={cn(btn.ghost, "mb-3 min-h-11 shrink-0 text-sm")} onClick={() => setEditing(null)}>
        <Plus className="size-4" /> {t.tasks.add}
      </button>
      {/* Зміна фільтра міняє список одразу; виконане чи видалене зникає плавно. */}
      <AnimatePresence key={`${filter}:${mine}`} mode="popLayout" initial={false}>
        {rows.map((r) => (
          <m.div key={r.key} {...listItem}>
            <TaskItem
              row={r}
              overdue={isOverdue(r, today)}
              from={r.note ? `${tpl(t.tasks.from, { t: r.note.title })}${r.item.at === undefined ? "" : ` · ${fmtTime(r.item.at)}`}` : undefined}
              onOpen={() => open(r)}
              onEdit={r.note?.isExample ? undefined : () => setEditing(r.key)}
            />
          </m.div>
        ))}
      </AnimatePresence>
      {!rows.length && <p className="panel mt-3 p-4 text-center text-sm text-mute">{t.tasks.empty}</p>}
      <TaskEditor target={editing === null ? null : editRow} onClose={() => setEditing(undefined)} />
    </Screen>
  );
}
