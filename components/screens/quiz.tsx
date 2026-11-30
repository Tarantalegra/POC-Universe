"use client";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { btn, Screen, TopBar } from "@/components/app/kit";
import { useNewNote } from "@/components/app/new-note";
import { useT } from "@/components/app/providers";
import { setState, useStore } from "@/lib/store";

export function Quiz() {
  const t = useT();
  const s = useStore();
  const router = useRouter();
  const newNote = useNewNote();
  const finish = () => {
    setState({ quizDone: true });
    router.push("/notes");
    newNote({ skipQuiz: true });
  };
  const option = (on: boolean) => cn("rounded-lg border-[1.5px] px-3 py-3 text-left text-sm font-semibold", on ? "border-brand bg-brand-dim" : "border-line bg-card");
  return (
    <Screen>
      <TopBar back="/" right={<button type="button" className="min-h-11 px-2 text-sm text-mute underline" onClick={finish}>{t.common.skip}</button>} />
      <h2 className="mb-2.5 text-[1.8125rem] font-extrabold leading-[1.08] tracking-tight">{t.quiz.title}</h2>
      <p className="text-mute">{t.quiz.lead}</p>
      <p className="mt-4 mb-2 font-bold">{t.quiz.q1}</p>
      <div className="grid grid-cols-2 gap-2">
        {(["meeting", "lecture", "interview", "call"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={s.template === v} className={option(s.template === v)} onClick={() => setState({ template: v })}>
            {t.templates[v]}
          </button>
        ))}
      </div>
      <p className="mt-4 mb-2 font-bold">{t.quiz.q2}</p>
      <div className="grid grid-cols-2 gap-2">
        {Object.entries(t.quiz.sources).map(([v, label]) => (
          <button key={v} type="button" aria-pressed={s.source === v} className={option(s.source === v)} onClick={() => setState({ source: v })}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-auto pt-5">
        <button type="button" className={btn.primary} onClick={finish}>{t.common.cont}</button>
      </div>
    </Screen>
  );
}
