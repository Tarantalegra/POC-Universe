"use client";
// Вкладки нотатки: золота «пігулка» ковзає, вміст тягнеться пальцем.
import { type PointerEvent, type RefObject, useEffect, useRef } from "react";
import { cn } from "cn";

type TabsProps<T extends string> = { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void };

export function Tabs<T extends string>({ value, options, onChange }: TabsProps<T>) {
  const index = options.findIndex((o) => o.value === value);
  return (
    // Лишаються зверху під час прокрутки.
    <div role="tablist" className="edge sticky -top-2 z-10 -mx-[18px] mb-1.5 shrink-0 px-[18px] pt-1.5 pb-2">
      <div className="glass relative flex rounded-full border border-line p-1">
        {options.map((o, i) => (
          <button
            key={o.value}
            type="button"
            role="tab"
            id={`tab-${o.value}`}
            aria-controls="note-panel"
            aria-selected={value === o.value}
            tabIndex={value === o.value ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              const next = (i + step + options.length) % options.length;
              onChange(options[next].value);
              (e.currentTarget.parentElement?.children[next] as HTMLElement).focus();
            }}
            className={cn("relative z-10 min-h-11 flex-1 rounded-full px-1 text-sm font-bold transition-colors duration-300", value === o.value ? "text-on-brand" : "text-mute")}
          >
            {o.label}
          </button>
        ))}
        <span aria-hidden="true" className="tab-line absolute inset-y-1 left-1 rounded-full bg-brand" style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(calc((${index} - var(--drag, 0)) * 100%))` }} />
      </div>
    </div>
  );
}

type PanelProps = { area: RefObject<HTMLDivElement | null>; id: string; labelledBy: string; direction: number; index: number; count: number; onIndex: (i: number) => void; locked?: boolean; children: React.ReactNode };

export function SwipePanel({ area, id, labelledBy, direction, index, count, onIndex, locked, children }: PanelProps) {
  const swipe = !locked;
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; on: boolean; base: number; trail: { x: number; t: number }[] } | null>(null);
  const moved = useRef(false);

  const place = (dx: number) => {
    const el = panel.current;
    if (!el) return;
    el.style.transform = dx ? `translateX(${dx}px)` : "";
    el.style.opacity = dx ? String(1 - Math.min(Math.abs(dx) / el.offsetWidth, 1) * 0.5) : "";
    area.current?.style.setProperty("--drag", String(dx / el.offsetWidth));
  };
  const settle = () => {
    area.current?.removeAttribute("data-dragging");
    place(0);
    drag.current = null;
  };
  // Нова вкладка починає з нуля.
  useEffect(() => {
    area.current?.style.setProperty("--drag", "0");
  }, [index, area]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) return void (drag.current = null);
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      d.on = moved.current = true;
      // Вхід вкладки ще триває - підхоплюємо її там, де вона зараз.
      const el = e.currentTarget;
      d.base = new DOMMatrix(getComputedStyle(el).transform).m41;
      el.getAnimations().forEach((a) => a.cancel());
      e.currentTarget.setPointerCapture(e.pointerId);
      area.current?.setAttribute("data-dragging", "");
      window.getSelection()?.removeAllRanges();
    }
    d.trail = [...d.trail.filter((p) => e.timeStamp - p.t < 100), { x: e.clientX, t: e.timeStamp }];
    // За крайньою вкладкою опір зростає що далі, то більше.
    const edge = (dx > 0 && index === 0) || (dx < 0 && index === count - 1);
    const width = e.currentTarget.offsetWidth;
    place(d.base + (edge ? (dx * width * 0.55) / (width + 0.55 * Math.abs(dx)) : dx));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d?.on) return void (drag.current = null);
    const dx = e.clientX - d.x;
    // Куди «долетів» би палець за інерцією (швидкість за останні 100 мс).
    const first = d.trail.find((p) => e.timeStamp - p.t < 100);
    const speed = first ? (e.clientX - first.x) / Math.max(16, e.timeStamp - first.t) : 0;
    const landing = dx + speed * 200;
    const next = index + (dx < 0 ? 1 : -1);
    settle();
    const far = Math.sign(landing) === Math.sign(dx) && Math.abs(landing) > e.currentTarget.offsetWidth * 0.35;
    if (far && next >= 0 && next < count) onIndex(next);
  };

  return (
    <div className="shrink-0 grow overflow-x-clip">
      <div
        key={id}
        ref={panel}
        id="note-panel"
        role="tabpanel"
        aria-labelledby={labelledBy}
        className={cn("swipe-panel min-h-full", direction !== 0 && "tab-in", swipe && "touch-pan-y")}
        style={{ "--dir": direction } as React.CSSProperties}
        onPointerDown={(e) => {
          moved.current = false;
          if (!swipe || (e.target as HTMLElement).closest("input, textarea")) return;
          // Біля краю екрана свайп належить системі («назад»).
          if (e.pointerType === "touch" && (e.clientX < 24 || e.clientX > window.innerWidth - 24)) return;
          drag.current = { x: e.clientX, y: e.clientY, on: false, base: 0, trail: [{ x: e.clientX, t: e.timeStamp }] };
        }}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={settle}
        onClickCapture={(e) => {
          if (!moved.current) return;
          moved.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {children}
      </div>
    </div>
  );
}
