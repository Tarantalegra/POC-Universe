"use client";
// Картка нотатки в списку: «…», правий клік і довге натискання відкривають те саме меню.
import { type Ref, useRef } from "react";
import Link from "next/link";
import { Ellipsis } from "lucide-react";
import * as m from "motion/react-m";
import { cn } from "cn";
import { fmtDate, fmtTime, tpl } from "@/lib/format";
import { activeSpeakers } from "@/lib/notes";
import { drop } from "@/lib/sound";
import { useStore } from "@/lib/store";
import type { Note } from "@/lib/types";
import { card, Tag } from "./kit";
import { listItem } from "./motion";
import { useT } from "./providers";

const HOLD_MS = 500;

export function NoteCard({ note, onMenu, ref }: { note: Note; onMenu?: () => void; ref?: Ref<HTMLLIElement> }) {
  const t = useT();
  const s = useStore();
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const held = useRef(false);
  const stop = () => {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  };
  return (
    <m.li
      ref={ref}
      {...listItem}
      className="relative"
      onContextMenu={
        onMenu &&
        ((e) => {
          e.preventDefault();
          stop();
          onMenu();
        })
      }
    >
      <Link
        href={`/notes/${note.id}`}
        className={cn(card, "flex items-center gap-3 p-3", onMenu && "pr-12 select-none [-webkit-touch-callout:none]")}
        draggable={false}
        onPointerDown={(e) => {
          held.current = false;
          if (!onMenu || e.pointerType === "mouse") return;
          stop();
          hold.current = {
            x: e.clientX,
            y: e.clientY,
            timer: setTimeout(() => {
              held.current = true;
              onMenu();
            }, HOLD_MS),
          };
        }}
        onPointerMove={(e) => hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 10 && stop()}
        onPointerUp={stop}
        onPointerCancel={stop}
        onClick={(e) => (held.current ? e.preventDefault() : drop())}
      >
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-card2 text-[1.375rem]">{note.emoji}</span>
        <span className="grid min-w-0">
          <b className="text-base break-words">
            {note.title}
            {note.isExample && <Tag className="ml-1.5 align-[2px]">{t.home.example}</Tag>}
          </b>
          <span className="text-[0.8125rem] text-mute">
            {fmtDate(note.createdAt, s.lang)} · {fmtTime(note.durationSec)} · {tpl(t.home.speakers, { n: activeSpeakers(note, s).length })}
          </span>
        </span>
      </Link>
      {onMenu && (
        <button type="button" className="absolute top-1/2 right-1.5 grid size-10 -translate-y-1/2 place-items-center rounded-full text-mute" aria-label={`${t.note.more}: ${note.title}`} onClick={onMenu}>
          <Ellipsis className="size-5" />
        </button>
      )}
    </m.li>
  );
}
