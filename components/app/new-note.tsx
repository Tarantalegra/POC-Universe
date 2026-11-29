"use client";
// «Нова нотатка» + згода. Доступно з будь-якого екрана через useNewNote().
import { createContext, useContext, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Mic, Upload } from "lucide-react";
import { cn } from "cn";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { guard, uploadFormats } from "@/config";
import { tpl } from "@/lib/format";
import { saveChunk } from "@/lib/idb";
import { limitView, startOfRecording } from "@/lib/limits";
import { getState, setState, useStore } from "@/lib/store";
import { templates } from "@/lib/types";
import { btn, field, Pills, Sheet } from "./kit";
import { LimitCard } from "./limit-card";
import { useT, useToast } from "./providers";

// Тривалість файлу за метаданими; null, якщо браузер не може її прочитати.
function mediaDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const media = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (value: number | null) => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done(null), 20_000);
    media.preload = "metadata";
    media.onloadedmetadata = () => done(Number.isFinite(media.duration) ? media.duration : null);
    media.onerror = () => done(null);
    media.src = url;
  });
}

const NewNoteContext = createContext<(opts?: { skipQuiz?: boolean }) => void>(() => {});
export const useNewNote = () => useContext(NewNoteContext);

export function NewNoteProvider({ children }: { children: React.ReactNode }) {
  const t = useT();
  const s = useStore();
  const router = useRouter();
  const path = usePathname();
  const toast = useToast();
  // Лист прив'язаний до сторінки, на якій його відкрили: після переходу він сам закривається.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [pending, setPending] = useState<null | "record" | "upload">(null);
  const [agree, setAgree] = useState(false);
  const file = useRef<File | null>(null);

  const open = (opts?: { skipQuiz?: boolean }) => {
    if (!s.quizDone && !opts?.skipQuiz) router.push("/quiz");
    else setOpenOn(opts?.skipQuiz ? "/notes" : path);
  };

  // Файл кладемо в браузер і віддаємо на обробку. Довший за залишок - спершу пейвол із поясненням.
  const importFile = async (picked: File) => {
    const seconds = await mediaDuration(picked);
    const left = limitView(getState(), Date.now()).leftSec;
    // Без ?demo=1 ліміт не блокує: обробляємо весь файл (у межах технічного максимуму).
    const enforced = getState().demo;
    const overLimit = enforced && seconds !== null && seconds > left + 2;
    if (seconds !== null && seconds > guard.maxAudioMin * 60) toast(tpl(t.newNote.cut, { max: guard.maxAudioMin }));
    const id = crypto.randomUUID();
    try {
      await saveChunk(id, 0, picked);
    } catch {
      toast(t.newNote.noStorage);
      return;
    }
    setState((cur) => ({
      ...(overLimit ? {} : startOfRecording(cur, Date.now())),
      job: {
        id, source: "file", status: "ready", createdAt: Date.now(), durationSec: Math.round(seconds ?? 0),
        mime: picked.type || "audio/mpeg", fileName: picked.name, context: cur.context.trim(), template: cur.template, language: cur.recLang,
        capSec: enforced ? (overLimit ? left : left + 2) : undefined, overLimit, fullSec: Math.round(seconds ?? 0),
      },
      context: "",
    }));
    router.push(overLimit ? "/paywall?why=file" : "/processing");
  };

  const go = (kind: "record" | "upload") => {
    setOpenOn(null);
    setPending(null);
    if (kind === "record") router.push("/record");
    else if (file.current) void importFile(file.current);
  };

  const start = (kind: "record" | "upload") => {
    if (getState().job) {
      setOpenOn(null);
      toast(t.newNote.pending);
      router.push("/processing");
    } else if (s.demo && limitView(s, Date.now()).leftSec <= 0) {
      setOpenOn(null);
      router.push("/paywall?why=limit");
    } else if (!s.consent) setPending(kind);
    else go(kind);
  };

  const chip = (label: string) => setState((cur) => ({ context: `${cur.context.trim() ? `${cur.context.trim()} ` : ""}${label}: ` }));
  const label = "mt-3.5 mb-1.5 block text-[13px] font-semibold text-mute";

  return (
    <NewNoteContext.Provider value={open}>
      {children}
      <Sheet open={openOn === path} onClose={() => setOpenOn(null)} title={t.newNote.title}>
        <LimitCard className="bg-app" />
        <label htmlFor="ctx" className={label}>{t.newNote.context}</label>
        <textarea id="ctx" rows={3} className={cn(field, "resize-none")} placeholder={t.newNote.placeholder} value={s.context} onChange={(e) => setState({ context: e.target.value })} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[t.newNote.chipTopic, t.newNote.chipPeople, t.newNote.chipTerms].map((c) => (
            <button key={c} type="button" onClick={() => chip(c)} className="rounded-full bg-brand-dim px-3 py-1.5 text-[13px] font-semibold text-brand-soft">
              + {c}
            </button>
          ))}
        </div>
        <span className={label}>{t.newNote.style}</span>
        <Pills label={t.newNote.style} value={s.template} onChange={(template) => setState({ template })} options={templates.map((v) => ({ value: v, label: t.templates[v] }))} />
        <span className={label}>{t.newNote.language}</span>
        <Pills
          label={t.newNote.language}
          value={s.recLang}
          onChange={(recLang) => setState({ recLang })}
          options={(["auto", "en", "uk"] as const).map((v) => ({ value: v, label: t.lang[v] }))}
        />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className={btn.primary} onClick={() => start("record")}>
            <Mic className="size-5" /> {t.newNote.record}
          </button>
          <label className={cn(btn.ghost, "cursor-pointer text-center leading-tight focus-within:outline-2 focus-within:outline-brand")}>
            <Upload className="size-5 shrink-0" /> {t.newNote.upload}
            <input
              type="file"
              accept="audio/*,video/*"
              className="sr-only"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                e.target.value = "";
                if (!picked) return;
                const extension = picked.name.split(".").pop()?.toUpperCase() ?? "";
                if (!/^(audio|video)\//.test(picked.type) && !uploadFormats.includes(extension)) return toast(t.newNote.badFormat);
                if (picked.size > guard.maxFileBytes) return toast(tpl(t.newNote.tooBig, { mb: guard.maxFileBytes / 1_000_000 }));
                file.current = picked;
                start("upload");
              }}
            />
          </label>
        </div>
        <p className="mt-2.5 text-center text-xs text-mute">{uploadFormats.join(", ")}</p>
      </Sheet>

      <Dialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent showCloseButton={false} className="max-w-[360px]! gap-3 rounded-[24px] bg-card2 p-5">
          <DialogTitle className="text-[21px] font-extrabold leading-tight">{t.consent.title}</DialogTitle>
          <DialogDescription>{t.consent.p1}</DialogDescription>
          <p className="text-sm text-mute">{pending === "upload" ? t.consent.p2 : `${t.consent.p2} ${t.consent.mic}`}</p>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" className="size-5 shrink-0 accent-brand" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>{t.consent.agree}</span>
          </label>
          <button
            type="button"
            className={cn(btn.primary, !agree && "opacity-50")}
            onClick={() => {
              if (!agree) return toast(t.consent.need);
              setState({ consent: true });
              if (pending) go(pending);
            }}
          >
            {pending === "upload" ? t.consent.okUpload : t.consent.ok}
          </button>
          <button type="button" className="text-sm text-mute underline" onClick={() => setPending(null)}>
            {t.common.cancel}
          </button>
        </DialogContent>
      </Dialog>
    </NewNoteContext.Provider>
  );
}
