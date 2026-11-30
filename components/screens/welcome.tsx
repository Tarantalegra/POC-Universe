"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { btn, LogoFull, Screen } from "@/components/app/kit";
import { LangOptions } from "@/components/app/lang-options";
import { useNewNote } from "@/components/app/new-note";
import { useHydrated, useT } from "@/components/app/providers";
import { en } from "@/i18n/en";
import { uk } from "@/i18n/uk";
import { getState, setState, useStore } from "@/lib/store";

const bars = Array.from({ length: 44 }, (_, i) => {
  const wave = Math.abs(Math.sin(i * 0.42));
  const h = Math.round(24 + wave * 110 + ((i * 37) % 36));
  return { x: 6 + i * 9, h, o: Number((0.25 + 0.75 * wave).toFixed(2)) };
});

function Pill({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={cn("fly absolute flex items-center gap-2 whitespace-nowrap rounded-full bg-ink px-3.5 py-2 text-sm font-bold text-app shadow-lg", className)}>
      <i className="size-2 rounded-full bg-brand ring-[3px] ring-brand-dim" />
      {children}
    </span>
  );
}

function LanguagePick() {
  const phone = navigator.language.toLowerCase().startsWith("uk") ? "uk" : "en";
  return (
    <Screen className="justify-center gap-6">
      <LogoFull className="w-[290px]" />
      <h1 className="panel px-4 py-3 text-center text-2xl font-extrabold">
        <span lang="en" className="block">{en.langPick.title}</span>
        <span lang="uk" className="mt-1 block text-lg text-mute">{uk.langPick.title}</span>
      </h1>
      <LangOptions value={phone} onPick={(lang) => setState({ lang, langPicked: true })} />
    </Screen>
  );
}

function SourcePick() {
  const t = useT();
  return (
    <Screen className="justify-center gap-5">
      <LogoFull className="w-[290px]" />
      <h1 className="panel px-4 py-3 text-center text-2xl font-extrabold">{t.quiz.q2}</h1>
      <div className="grid grid-cols-2 gap-2.5">
        {Object.entries(t.quiz.sources).map(([value, label]) => (
          <button key={value} type="button" className="min-h-16 rounded-card border-[1.5px] border-line bg-card2 px-3 py-3 text-left text-base font-semibold" onClick={() => setState({ source: value, sourceAsked: true })}>
            {label}
          </button>
        ))}
      </div>
      <button type="button" className="min-h-11 text-sm text-mute underline" onClick={() => setState({ sourceAsked: true })}>{t.common.skip}</button>
    </Screen>
  );
}

export function Welcome() {
  const t = useT();
  const s = useStore();
  const hydrated = useHydrated();
  const newNote = useNewNote();
  const router = useRouter();
  // Хто вже користувався застосунком, одразу бачить свої нотатки.
  useEffect(() => {
    const s = getState();
    if (s.quizDone || s.notes.length) router.replace("/notes");
  }, [router]);
  // Збережений вибір ще не прочитано: порожньо, щоб екран не блимнув іншим.
  if (!hydrated) return <Screen>{null}</Screen>;
  // Перший запуск: мова (мову телефона вже позначено), потім «звідки знаєш», далі перший екран.
  const firstRun = !s.quizDone && !s.consent && !s.notes.length;
  if (firstRun && !s.langPicked) return <LanguagePick />;
  if (firstRun && !s.sourceAsked && !s.source) return <SourcePick />;
  return (
    <Screen>
      <LogoFull className="w-[240px]" />
      <div className="relative -mx-[18px] my-1 h-[180px] shrink-0 overflow-hidden" aria-hidden="true">
        <svg className="welcome-bars absolute inset-0 size-full fill-brand" viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice">
          {bars.map((b) => (
            <rect key={b.x} x={b.x} y={105 - b.h / 2} width="5" height={b.h} rx="2.5" opacity={b.o} />
          ))}
        </svg>
        <Pill className="top-4 left-5 -rotate-6">{t.welcome.pill1}</Pill>
        <Pill className="top-[74px] right-4 rotate-5">{t.welcome.pill2}</Pill>
        <Pill className="top-[128px] left-11 -rotate-3">{t.welcome.pill3}</Pill>
      </div>
      <div className="panel mb-4 px-4 py-3.5">
      <h1 className="mb-2 text-[1.8125rem] font-extrabold leading-[1.08] tracking-tight">{t.welcome.title}</h1>
      <p className="text-mute">{t.welcome.lead}</p>
      </div>
      <div className="mt-auto grid gap-2.5">
        <button type="button" className={btn.primary} onClick={() => newNote()}>{t.welcome.record}</button>
        <Link href="/notes/demo" className="grid min-h-11 place-items-center justify-self-center px-3 text-sm font-semibold text-mute underline underline-offset-4">{t.welcome.tryExample}</Link>
      </div>
    </Screen>
  );
}
