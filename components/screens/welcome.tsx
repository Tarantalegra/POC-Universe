"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { btn, Logo, Pills, Screen } from "@/components/app/kit";
import { useNewNote } from "@/components/app/new-note";
import { useT } from "@/components/app/providers";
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

export function Welcome() {
  const t = useT();
  const { lang } = useStore();
  const newNote = useNewNote();
  const router = useRouter();
  // Хто вже користувався застосунком, одразу бачить свої нотатки.
  useEffect(() => {
    const s = getState();
    if (s.quizDone || s.notes.length) router.replace("/notes");
  }, [router]);
  return (
    <Screen>
      <div className="flex items-center justify-between gap-2">
        <Logo />
        <Pills
          value={lang}
          onChange={(l) => setState({ lang: l })}
          options={[{ value: "en", label: "EN" }, { value: "uk", label: "UK" }]}
        />
      </div>
      <div className="relative -mx-[18px] my-1 h-[210px] shrink-0 overflow-hidden" aria-hidden="true">
        <svg className="welcome-bars absolute inset-0 size-full fill-brand" viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice">
          {bars.map((b) => (
            <rect key={b.x} x={b.x} y={105 - b.h / 2} width="5" height={b.h} rx="2.5" opacity={b.o} />
          ))}
        </svg>
        <Pill className="top-6 left-5 -rotate-6">{t.welcome.pill1}</Pill>
        <Pill className="top-[86px] right-4 rotate-5">{t.welcome.pill2}</Pill>
        <Pill className="top-[148px] left-11 -rotate-3">{t.welcome.pill3}</Pill>
      </div>
      <h1 className="mt-1.5 mb-2.5 text-[1.8125rem] font-extrabold leading-[1.08] tracking-tight">{t.welcome.title}</h1>
      <p className="mb-4 text-mute">{t.welcome.lead}</p>
      <div className="mt-auto grid gap-2.5">
        <Link href="/notes/demo" className={btn.primary}>{t.welcome.tryExample}</Link>
        <button type="button" className={btn.ghost} onClick={() => newNote()}>{t.welcome.record}</button>
      </div>
    </Screen>
  );
}
