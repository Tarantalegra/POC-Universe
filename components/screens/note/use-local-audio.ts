"use client";
// Копія власного запису з IndexedDB як адреса для плеєра.
import { useEffect, useState } from "react";
import { readAudio } from "@/lib/idb";
import type { Note } from "@/lib/types";

export function useLocalAudio(note: Note): string | undefined {
  const [local, setLocal] = useState<{ id: string; url: string } | null>(null);
  const { id, audioType } = note;
  useEffect(() => {
    if (!audioType) return;
    let url: string | undefined;
    let gone = false;
    readAudio(id, audioType).then(
      (blob) => {
        if (gone || !blob.size) return;
        url = URL.createObjectURL(blob);
        setLocal({ id, url });
      },
      () => {},
    );
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, audioType]);
  return note.audioUrl ?? (audioType && local?.id === id ? local.url : undefined);
}
