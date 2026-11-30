"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as m from "motion/react-m";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "cn";
import { brand } from "@/brand";
import { drop } from "@/lib/sound";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { X } from "lucide-react";
import { useT } from "./providers";

export const btn = {
  primary:
    "glow-btn flex min-h-[54px] w-full items-center justify-center gap-2 rounded-card bg-brand px-4 text-base font-bold text-on-brand transition active:scale-[.98]",
  ghost:
    "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-card border border-line bg-card2 px-4 text-base font-bold text-ink transition active:scale-[.98]",
};
export const card = "lift rounded-card border border-line bg-card";
export const field = "w-full rounded-lg border border-line bg-app px-3 py-2.5 text-base text-ink placeholder:text-mute/70";
export const iconBtn = "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink";

// Екран: прокручуваний вміст і, за потреби, прибита знизу панель.
// Панель лежить поверх вмісту, тому прокрутка лишає під нею місце на її висоту.
export function Screen({ children, footer, className }: { children: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  const [under, setUnder] = useState(0);
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(() => setUnder(el.offsetHeight));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <m.div
        layoutScroll
        data-scroll
        className={cn("relative flex min-h-0 flex-1 flex-col overflow-y-auto px-[18px] pt-[calc(14px+env(safe-area-inset-top,0px))] pb-[calc(24px+env(safe-area-inset-bottom,0px))]", className)}
        style={footer ? { paddingBottom: under + 24, scrollPaddingBottom: under + 8 } : undefined}
      >
        {children}
      </m.div>
      {footer && (
        <div ref={measure} className="absolute inset-x-0 bottom-0 z-20">
          {footer}
        </div>
      )}
    </div>
  );
}

export function TopBar({ back, title, right }: { back?: string; title?: string; right?: React.ReactNode }) {
  const t = useT();
  return (
    <div className="mb-3 flex min-h-11 shrink-0 items-center justify-between gap-2">
      {back ? (
        <Link href={back} className={iconBtn} aria-label={t.common.back}>
          <ChevronLeft className="size-5" />
        </Link>
      ) : null}
      {title ? <h1 className="text-xl font-extrabold">{title}</h1> : null}
      <div className="flex min-w-10 items-center justify-end gap-2">{right}</div>
    </div>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return <Image {...brand.logo.mark} alt="" unoptimized priority className={cn("size-9 shrink-0", className)} />;
}

export function Logo({ label = brand.name }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 font-heading text-lg font-extrabold">
      <LogoMark />
      {label}
    </div>
  );
}

// Повна емблема: знак і назва.
export function LogoFull({ className }: { className?: string }) {
  return <Image {...brand.logo.full} alt={brand.name} unoptimized priority className={cn("mx-auto h-auto w-[250px] shrink-0", className)} />;
}

export function Pills<T extends string>({ value, options, onChange, label, className }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => {
            if (value !== o.value) drop();
            onChange(o.value);
          }}
          className={cn(
            "min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors",
            value === o.value ? "border-brand bg-brand text-on-brand" : "border-line bg-card",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full bg-brand-dim px-2 py-0.5 text-xs font-extrabold text-brand", className)}>{children}</span>;
}

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const t = useT();
  // На комп'ютері аркуш стоїть над колонкою застосунку, а не посеред екрана (бічна панель 256 + відступ 24).
  const withSidebar = usePathname() !== "/";
  useEffect(() => {
    if (open) drop();
  }, [open]);
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} showSwipeHandle>
      <DrawerContent className={cn("mx-auto w-full max-w-[460px] rounded-t-sheet! border-line bg-card", withSidebar && "md:left-[280px]!", !open && "pointer-events-none! **:pointer-events-none!")}>
        <div className="flex shrink-0 items-center justify-between gap-2 px-[18px] pt-1 pb-2">
          <DrawerTitle className="text-xl font-extrabold">{title}</DrawerTitle>
          <DrawerClose className={cn(iconBtn, "bg-card2")} aria-label={t.common.close}>
            <X className="size-4" />
          </DrawerClose>
        </div>
        <m.div layoutScroll className={cn("sheet-body min-h-0 overflow-y-auto px-[18px] text-base", footer ? "pb-3" : "pb-[calc(24px+env(safe-area-inset-bottom,0px))]")}>{children}</m.div>
        {footer && <div className="shrink-0 border-t border-line px-[18px] pt-3 pb-[calc(14px+env(safe-area-inset-bottom,0px))]">{footer}</div>}
      </DrawerContent>
    </Drawer>
  );
}
