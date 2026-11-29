"use client";
import { useState } from "react";
import { Pills, Screen, TopBar } from "@/components/app/kit";
import { useT } from "@/components/app/providers";
import { TabBar } from "@/components/app/shell";
import { TaskItem } from "@/components/app/task-item";
import { tpl } from "@/lib/format";
import { openTaskCount, taskKey, taskNotes } from "@/lib/notes";
import { useStore } from "@/lib/store";

type Filter = "open" | "done" | "all";

export function Tasks() {
  const t = useT();
  const s = useStore();
  const [filter, setFilter] = useState<Filter>("open");
  const groups = taskNotes(s)
    .map((note) => ({
      note,
      items: note.notes.actionItems
        .map((item, index) => ({ item, index }))
        .filter(({ index }) => filter === "all" || s.doneTasks.includes(taskKey(note.id, index)) === (filter === "done")),
    }))
    .filter((g) => g.items.length);
  return (
    <Screen footer={<TabBar />}>
      <TopBar back="/notes" title={t.tasks.title} right={null} />
      <p className="mb-2.5 text-[13px] text-mute">{tpl(t.tasks.meta, { n: openTaskCount(s) })}</p>
      <div className="mb-3">
        <Pills value={filter} onChange={setFilter} options={(["open", "done", "all"] as const).map((v) => ({ value: v, label: t.tasks[v] }))} />
      </div>
      {groups.map(({ note, items }) => (
        <section key={note.id} className="mb-3">
          {items.map(({ item, index }) => (
            <TaskItem key={index} noteId={note.id} index={index} item={item} />
          ))}
          <p className="text-xs text-mute">{tpl(t.tasks.from, { t: note.title })}</p>
        </section>
      ))}
      {!groups.length && <p className="mt-6 text-center text-sm text-mute">{t.tasks.empty}</p>}
    </Screen>
  );
}
