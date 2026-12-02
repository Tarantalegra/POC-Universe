"use client";
// Браузер стер копію аудіо: людина додає той самий файл, без обробки й запитів.
import { useState } from "react";
import { Upload } from "lucide-react";
import { DriveButton } from "@/components/app/drive-button";
import { useT, useToast } from "@/components/app/providers";
import { guard, uploadFormats } from "@/config";
import { fmtTime, tpl } from "@/lib/format";
import { deleteAudio, keepStorage, saveChunk } from "@/lib/idb";
import { mediaDuration, mediaType } from "@/lib/media";
import { setState } from "@/lib/store";
import type { Note } from "@/lib/types";

const button = "flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand bg-card px-3.5 text-sm font-semibold text-brand";

export function AddAudio({ note, onAdded }: { note: Note; onAdded: () => void }) {
  const t = useT();
  const toast = useToast();
  // Файл іншої тривалості додаємо лише після підтвердження.
  const [other, setOther] = useState<{ file: File; seconds: number } | null>(null);

  const save = async (file: File) => {
    keepStorage();
    try {
      await deleteAudio(note.id);
      await saveChunk(note.id, 0, file);
    } catch {
      toast(t.newNote.noStorage);
      return;
    }
    setState((cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, audioType: mediaType(file) ?? "audio/mpeg" } : n)) }));
    onAdded();
    toast(t.note.audioAdded);
  };

  const pick = async (file: File) => {
    if (!mediaType(file)) return toast(tpl(t.newNote.badFormat, { list: uploadFormats.join(", ") }));
    if (file.size > guard.maxFileBytes) return toast(tpl(t.newNote.tooBig, { mb: guard.maxFileBytes / 1_000_000 }));
    const seconds = await mediaDuration(file);
    // cutFrom - повна тривалість обрізаного запису; 0 означає, що вона невідома.
    const differs = seconds !== null && (note.cutFrom === 0 ? seconds < note.durationSec - 5 : Math.abs(seconds - (note.cutFrom ?? note.durationSec)) > 5);
    if (differs) setOther({ file, seconds });
    else await save(file);
  };

  return (
    <div className="grid gap-2 text-[0.8125rem]" role="status">
      <p>{t.note.audioLost}</p>
      {other && <p className="text-danger">{tpl(t.note.audioOther, { file: fmtTime(other.seconds), note: fmtTime(note.cutFrom || note.durationSec) })}</p>}
      <div className="flex flex-wrap gap-2">
        {other && (
          <button type="button" className={button} onClick={() => save(other.file)}>{t.note.addAnyway}</button>
        )}
        <label className={`${button} cursor-pointer focus-within:outline-2 focus-within:outline-brand`}>
          <Upload className="size-4" /> {t.note.addAudio}
          <input
            type="file"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void pick(file);
            }}
          />
        </label>
        <DriveButton onFile={(f) => void pick(f)} className={button} />
      </div>
    </div>
  );
}
