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
      <div className="panel mb-2.5 px-4 pt-3.5">
      <h2 className="mb-2.5 text-[1.8125rem] font-extrabold leading-[1.08] tracking-tight">{t.quiz.title}</h2>
      <p className="text-mute">{t.quiz.lead}</p>
      <p className="mt-4 mb-3 font-bold">{t.quiz.q1}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(["meeting", "lecture", "interview", "call"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={s.template === v} className={option(s.template === v)} onClick={() => setState({ template: v })}>
            {t.templates[v]}
          </button>
        ))}
      </div>
      <div className="mt-auto pt-5">
        <button type="button" className={btn.primary} onClick={finish}>{t.common.cont}</button>
      </div>
    </Screen>
  );
}
