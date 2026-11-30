"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, TriangleAlert } from "lucide-react";
import { cn } from "cn";
import { btn, card, Screen } from "@/components/app/kit";
import { useHydrated, useT } from "@/components/app/providers";
import { readAudio } from "@/lib/idb";
import { discardJob, processJob } from "@/lib/pipeline";
import { drop } from "@/lib/sound";
import { useStore } from "@/lib/store";

export function Processing() {
  const t = useT();
  const router = useRouter();
  const hydrated = useHydrated();
  const job = useStore().job;
  const finished = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const jobId = job?.id;
  const failed = job?.status === "error";
  const step = job?.step ?? 0;

  const overLimit = job?.overLimit === true;

  useEffect(() => {
    if (!hydrated || finished.current) return;
    if (overLimit) return router.replace("/paywall?why=file");
    if (!jobId) {
      router.replace("/notes");
      return;
    }
    // Помилку показуємо й чекаємо на «Спробувати ще».
    if (failed && attempt === 0) return;
    processJob(jobId).then(
      (noteId) => {
        finished.current = true;
        drop();
        router.replace(`/notes/${noteId}`);
      },
      () => setAttempt(0),
    );
    // failed навмисно не в залежностях: інакше помилка одразу запускала б нову спробу.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, jobId, overLimit, attempt, router]);

  useEffect(() => {
    if (jobId) router.prefetch(`/notes/${jobId}`);
  }, [jobId, router]);

  const download = async () => {
    if (!job) return;
    const audio = await readAudio(job.id, job.mime);
    if (!audio.size) return;
    const extension = job.fileName?.split(".").pop() ?? (job.mime.includes("mp4") ? "m4a" : job.mime.includes("ogg") ? "ogg" : "webm");
    const url = URL.createObjectURL(audio);
    Object.assign(document.createElement("a"), { href: url, download: `recording.${extension}` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const errors: Record<string, string> = t.processing.errors;
  // Нотатка вже створена, але сторінка ще вантажиться: лишаємо кроки, а не порожній екран.
  if (!hydrated) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <h1 className="panel mt-4 px-4 py-3.5 text-[1.8125rem] font-extrabold leading-[1.08] tracking-tight">{failed ? t.processing.failed : t.processing.title}</h1>
      {failed ? (
        <>
          <div className={cn(card, "mt-6 flex gap-3 p-4 text-base")} role="alert">
            <TriangleAlert className="size-6 shrink-0 text-brand" />
            <p>{errors[job.error ?? "server"] ?? t.processing.errors.server}</p>
          </div>
          <div className="mt-auto grid gap-2.5 pt-6">
            {job.error !== "no_audio" && (
              <button type="button" className={btn.primary} onClick={() => setAttempt((a) => a + 1)}>{t.processing.retry}</button>
            )}
            {job.error === "busy" && <Link href="/notes/demo" className={btn.ghost}>{t.processing.example}</Link>}
            {!job.lines && job.error !== "no_audio" && (
              <button type="button" className={btn.ghost} onClick={download}>{t.processing.download}</button>
            )}
            <button type="button" className="p-2 text-sm text-danger underline" onClick={discardJob}>{t.processing.discard}</button>
          </div>
        </>
      ) : (
        <>
          <ol className={cn(card, "mt-6 mb-3 grid gap-1 p-2")} aria-live="polite">
            {t.processing.steps.map((label, i) => {
              const state = !job || i < step ? "done" : i === step ? "now" : "next";
              return (
                <li key={label} aria-current={state === "now" ? "step" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-lg px-2 text-base transition-colors", state === "now" && "shimmer bg-brand-dim", state === "next" && "text-mute")}>
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", state === "done" ? "pop bg-brand text-on-brand" : state === "next" && "border border-line")} aria-hidden="true">
                    {state === "done" && <Check className="size-4" strokeWidth={3} />}
                    {state === "now" && <LoaderCircle className="size-6 animate-spin text-brand" />}
                  </span>
                  <b className="font-semibold">{label}</b>
                </li>
              );
            })}
          </ol>
          <p className="panel px-3 py-2 text-center text-xs text-mute">{t.processing.leave}</p>
        </>
      )}
    </Screen>
  );
}
