"use client";
// Копія власного запису з IndexedDB як адреса для плеєра.
// lost: нотатка пам'ятає про аудіо, а копії в браузері вже немає.
import { useEffect, useState } from "react";
import { readAudio } from "@/lib/idb";
import type { Note } from "@/lib/types";

export function useLocalAudio(note: Note) {
  const [version, setVersion] = useState(0);
  const [local, setLocal] = useState<{ key: string; url?: string } | null>(null);
  const { id, audioType } = note;
  const key = `${id}:${audioType}:${version}`;
  useEffect(() => {
    if (!audioType || note.audioUrl) return;
    let url: string | undefined;
    let gone = false;
    readAudio(id, audioType).then(
      (blob) => {
        if (gone) return;
        if (blob.size) url = URL.createObjectURL(blob);
        setLocal({ key, url });
      },
      () => !gone && setLocal({ key }),
    );
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, audioType, key, note.audioUrl]);
  const read = audioType && local?.key === key ? local : null;
  return {
    src: note.audioUrl ?? read?.url,
    lost: !note.audioUrl && read !== null && !read.url,
    reload: () => setVersion((v) => v + 1),
  };
}
