"use client";
// Усі спікери в одному місці: послухати зразок, назвати, об'єднати.
import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { card, field, Sheet } from "@/components/app/kit";
import { listItem } from "@/components/app/motion";
import { useT, useToast } from "@/components/app/providers";
import { fmtTime, tpl } from "@/lib/format";
import { activeSpeakers, speakerLines, speakerName } from "@/lib/notes";
import { setState, useStore } from "@/lib/store";
import type { Note } from "@/lib/types";
import type { Audio } from "./player";
import { colorOf, saveName } from "./transcript";

const SAMPLE_SEC = 12;

export function SpeakersSheet({ note, open, onClose, audio, hasAudio, addAudio }: { note: Note; open: boolean; onClose: () => void; audio: Audio; hasAudio: boolean; addAudio?: React.ReactNode }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const [merging, setMerging] = useState<string | null>(null);
  const [sample, setSample] = useState<string | null>(null);
  const speakers = activeSpeakers(note, s);
  return (
    <Sheet open={open} onClose={onClose} title={t.note.spk}>
      {addAudio && <div className="mb-3">{addAudio}</div>}
      {/* Об'єднаний спікер зникає, решта переїжджають на його місце. */}
      <div className="relative">
      <AnimatePresence mode="popLayout" initial={false}>
      {speakers.map(({ id }) => {
        const lines = speakerLines(note, id, s);
        const longest = [...lines].sort((a, b) => b.text.length - a.text.length)[0];
        const seconds = Math.round(lines.reduce((sum, l) => sum + l.end - l.start, 0));
        const playing = audio.playing && sample === id;
        const name = speakerName(note, id, s, t);
        return (
          <m.div key={id} {...listItem} className={`${card} mb-2.5 bg-app p-3`}>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!hasAudio || !longest}
                onClick={() => {
                  if (playing) return audio.toggle();
                  if (!longest) return;
                  setSample(id);
                  audio.playFrom(longest.start, Math.min(longest.end + 1, longest.start + SAMPLE_SEC));
                }}
                aria-label={`${playing ? t.record.pause : t.note.sample}: ${name}`}
                className="grid size-10 shrink-0 place-items-center rounded-full text-app disabled:opacity-50"
                style={{ background: colorOf(note, id) }}
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
              <input
                className={field}
                maxLength={60}
                value={s.speakerNames[`${note.id}:${id}`] ?? note.speakers.find((sp) => sp.id === id)?.name ?? ""}
                placeholder={tpl(t.note.speaker, { id })}
                aria-label={`${t.note.rename}: ${tpl(t.note.speaker, { id })}`}
                onChange={(e) => saveName(note.id, id, e.target.value)}
                onBlur={(e) => saveName(note.id, id, e.target.value.trim())}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[0.8125rem] text-mute">
              <span className="tabular-nums">{tpl(t.note.spoke, { time: fmtTime(seconds) })}</span>
              {speakers.length > 1 && (
                <button type="button" aria-expanded={merging === id} className="py-1.5 font-semibold text-brand" onClick={() => setMerging(merging === id ? null : id)}>
                  {t.note.merge}…
                </button>
              )}
            </div>
            {merging === id && (
              <m.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mt-1.5 flex flex-wrap gap-1.5">
                {speakers.filter((o) => o.id !== id).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className="rounded-full border border-line bg-card px-3 py-2 text-sm font-semibold"
                    onClick={() => {
                      setState((cur) => ({ speakerMerges: { ...cur.speakerMerges, [`${note.id}:${id}`]: o.id } }));
                      setMerging(null);
                      toast(t.note.merged);
                    }}
                  >
                    {speakerName(note, o.id, s, t)}
                  </button>
                ))}
              </m.div>
            )}
          </m.div>
        );
      })}
      </AnimatePresence>
      </div>
    </Sheet>
  );
}
