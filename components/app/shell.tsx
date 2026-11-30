"use client";
// Телефон: застосунок на весь екран. Комп'ютер: та сама колонка + бічна панель.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckSquare, ListMusic, Mic, User } from "lucide-react";
import { cn } from "cn";
import { drop } from "@/lib/sound";
import { btn, LogoFull } from "./kit";
import { LimitCard } from "./limit-card";
import { useNewNote } from "./new-note";
import { useT } from "./providers";

const focused = ["/", "/quiz", "/record", "/processing"];

export function Shell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const path = usePathname();
  const newNote = useNewNote();
  const links = [
    { href: "/notes", label: t.nav.notes, Icon: ListMusic },
    { href: "/tasks", label: t.nav.tasks, Icon: CheckSquare },
    { href: "/profile", label: t.nav.profile, Icon: User },
  ];
  return (
    <div className="flex h-dvh justify-center gap-6 md:px-6">
      {!focused.includes(path) && (
        <aside className="hidden w-64 shrink-0 flex-col gap-2 py-8 md:flex">
          <Link href="/notes" className="mb-4">
            <LogoFull className="w-[220px]" />
          </Link>
          {links.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => path !== href && drop()}
              className={cn("flex items-center gap-3 rounded-lg border px-3.5 py-2.5 font-semibold", path.startsWith(href) ? "border-brand text-brand" : "border-line bg-card")}
            >
              <Icon className="size-5" /> {label}
            </Link>
          ))}
          <button type="button" className={cn(btn.primary, "mt-2")} onClick={() => newNote()}>
            <Mic className="size-5" /> {t.nav.newNote}
          </button>
          <LimitCard className="mt-auto" />
        </aside>
      )}
      <main className="relative flex h-dvh w-full max-w-[460px] flex-col overflow-clip bg-app md:border-x md:border-line">
        <div aria-hidden="true" className="space" />
        {children}
      </main>
    </div>
  );
}

// Нижнє меню з кнопкою запису по центру.
export function TabBar() {
  const t = useT();
  const path = usePathname();
  const newNote = useNewNote();
  const tab = (href: string, label: string, Icon: typeof User) => (
    <Link href={href} onClick={() => path !== href && drop()} aria-current={path === href ? "page" : undefined} className={cn("grid min-h-11 content-center justify-items-center gap-0.5 text-xs font-semibold", path === href ? "text-brand" : "text-mute")}>
      <Icon className="size-[22px]" />
      {label}
    </Link>
  );
  return (
    <nav className="glass grid shrink-0 grid-cols-[1fr_auto_1fr] items-end gap-2.5 border-t border-line px-4 pt-2.5 pb-[calc(12px+env(safe-area-inset-bottom,0px))] md:hidden">
      <div className="grid grid-cols-2">
        {tab("/notes", t.nav.notes, ListMusic)}
        {tab("/tasks", t.nav.tasks, CheckSquare)}
      </div>
      <span className="halo relative grid -translate-y-2.5" data-on="true">
      <button
        type="button"
        onClick={() => newNote()}
        aria-label={t.nav.newNote}
        className="relative grid size-[68px] place-items-center rounded-full bg-brand text-on-brand shadow-[0_10px_30px_var(--b-brand-glow)] ring-[6px] ring-app"
      >
        <Mic className="size-7" />
      </button>
      </span>
      {tab("/profile", t.nav.profile, User)}
    </nav>
  );
}
