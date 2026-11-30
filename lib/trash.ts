"use client";
// Видалення з «Скасувати»: нотатка зникає зі списку одразу, а аудіо й дані - коли мине час.
import { deleteAudio } from "./idb";
import { getState, setState } from "./store";

export const UNDO_MS = 5000;

export function removeNote(id: string) {
  setState((s) => {
    const index = s.notes.findIndex((n) => n.id === id);
    if (index < 0) return {};
    return {
      notes: s.notes.filter((n) => n.id !== id),
      trash: [...s.trash, { note: s.notes[index], index, until: Date.now() + UNDO_MS }],
      // Повторну обробку видаленої нотатки зупиняємо, інакше вона повернулась би.
      ...(s.job?.id === id ? { job: null } : {}),
    };
  });
}

export function restoreNote(id: string) {
  setState((s) => {
    const item = s.trash.find((x) => x.note.id === id);
    if (!item) return {};
    const notes = [...s.notes];
    notes.splice(Math.min(item.index, notes.length), 0, item.note);
    return { notes, trash: s.trash.filter((x) => x !== item) };
  });
}

export function purgeTrash(now: number) {
  const old = getState().trash.filter((x) => x.until <= now);
  if (!old.length) return;
  old.forEach((x) => deleteAudio(x.note.id).catch(() => {}));
  setState((s) => ({ trash: s.trash.filter((x) => x.until > now) }));
}
