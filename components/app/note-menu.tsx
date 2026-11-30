"use client";
// Меню нотатки «…»: перейменувати або видалити (з «Скасувати»).
import { useState } from "react";
import { Pencil, TextCursorInput, Trash2 } from "lucide-react";
import { setState } from "@/lib/store";
import { removeNote, restoreNote, UNDO_MS } from "@/lib/trash";
import type { Note } from "@/lib/types";
import { btn, field, Sheet } from "./kit";
import { useT, useToast } from "./providers";

const row = "flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-[15px]";

export function NoteMenu({ note, open, onClose, onDelete, onEdit }: { note?: Note; open: boolean; onClose: () => void; onDelete?: () => void; onEdit?: () => void }) {
  const t = useT();
  const toast = useToast();
  const [name, setName] = useState<string | null>(null);
  const close = () => {
    setName(null);
    onClose();
  };
  const remove = (id: string) => {
    close();
    onDelete?.();
    removeNote(id);
    toast(t.note.deleted, { label: t.note.undo, run: () => restoreNote(id), ms: UNDO_MS });
  };
  return (
    <Sheet open={open} onClose={close} title={note?.title ?? ""}>
      {note && name === null && (
        <>
          <button type="button" className={row} onClick={() => setName(note.title)}>
            <Pencil className="size-5 text-brand" /> {t.note.renameNote}
          </button>
          {onEdit && (
            <button
              type="button"
              className={row}
              onClick={() => {
                close();
                onEdit();
              }}
            >
              <TextCursorInput className="size-5 text-brand" /> {t.note.editText}
            </button>
          )}
          <button type="button" className={row} onClick={() => remove(note.id)}>
            <Trash2 className="size-5 text-danger" /> {t.note.delete}
          </button>
        </>
      )}
      {note && name !== null && (
        <form
          className="grid gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            const title = name.trim();
            if (title && title !== note.title) setState((s) => ({ notes: s.notes.map((n) => (n.id === note.id ? { ...n, title, renamed: true } : n)) }));
            close();
          }}
        >
          <input className={field} autoFocus maxLength={120} value={name} onChange={(e) => setName(e.target.value)} aria-label={t.note.noteName} />
          <button type="submit" className={btn.primary}>{t.common.save}</button>
        </form>
      )}
    </Sheet>
  );
}
