"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { cn } from "cn";
import { btn, card, Screen } from "@/components/app/kit";
import { useHydrated, useT } from "@/components/app/providers";
import { readAudio } from "@/lib/idb";
import { discardJob, processJob } from "@/lib/pipeline";
import { useStore } from "@/lib/store";

export function Processing() {
  const t = useT();
  const router = useRouter();
  const hydrated = useHydrated();
  const job = useStore().job;
  const finished = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [stepTime, setStepTime] = useState({ step: 0, seconds: 0 });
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

  useEffect(() => {
    const id = setInterval(() => setStepTime((v) => (v.step === step ? { step, seconds: v.seconds + 0.5 } : { step, seconds: 0 })), 500);
    return () => clearInterval(id);
  }, [step]);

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
  const running = stepTime.step === step ? Math.round(95 * (1 - Math.exp(-stepTime.seconds / 14))) : 0;

  return (
    <Screen>
      <h1 className="mt-4 text-[29px] font-extrabold leading-[1.08] tracking-tight">{failed ? t.processing.failed : t.processing.title}</h1>
      {failed ? (
        <>
          <div className={cn(card, "mt-6 flex gap-3 p-4 text-[15px]")} role="alert">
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
          <ol className={cn(card, "mt-6 mb-3 grid gap-3.5 p-4")} aria-live="polite">
            {t.processing.steps.map((label, i) => {
              const pct = !job || i < step ? 100 : i === step ? running : 0;
              return (
                <li key={label} className="grid grid-cols-[1fr_auto] gap-x-2.5 gap-y-1.5 text-[15px]">
                  <b className="font-semibold">{label}</b>
                  <span className="text-sm tabular-nums text-mute">{pct}%</span>
                  <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-brand-dim">
                    <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="text-center text-xs text-mute">{t.processing.leave}</p>
        </>
      )}
    </Screen>
  );
}
