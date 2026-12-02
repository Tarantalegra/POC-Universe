"use client";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { en, type Dictionary } from "@/i18n/en";
import { uk } from "@/i18n/uk";
import { unlockSound } from "@/lib/sound";
import { visit } from "@/lib/limits";
import { setState, useStore } from "@/lib/store";
import { purgeTrash } from "@/lib/trash";
import { Motion } from "./motion";

const dictionaries: Record<"en" | "uk", Dictionary> = { en, uk };

export function useT(): Dictionary {
  return dictionaries[useStore().lang];
}

// Поточний час із кроком 1 с; null під час серверного рендеру.
let clock = 0;
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
function subscribeClock(l: () => void) {
  clockListeners.add(l);
  if (!timer) {
    timer = setInterval(() => {
      clock = Date.now();
      clockListeners.forEach((x) => x());
    }, 1000);
  }
  return () => {
    clockListeners.delete(l);
    if (!clockListeners.size) {
      clearInterval(timer);
      timer = undefined;
      clock = 0;
    }
  };
}
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribeClock,
    () => (clock ||= Date.now()),
    () => null,
  );
}

// false під час серверного рендеру й гідрації: дані з браузера ще не прочитані.
const never = () => () => {};
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

type ToastAction = { label: string; run: () => void; ms: number };
const ToastContext = createContext<(text: string, action?: ToastAction) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function Providers({ children }: { children: React.ReactNode }) {
  const { lang, trash } = useStore();
  const [toast, setToast] = useState<{ text: string; action?: ToastAction } | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((text: string, action?: ToastAction) => {
    setToast({ text, action });
    clearTimeout(hide.current);
    hide.current = setTimeout(() => setToast(null), action?.ms ?? 2800);
  }, []);
  // Видалене остаточно прибираємо, коли мине час на «Скасувати» (або під час наступного відкриття).
  useEffect(() => {
    if (!trash.length) return;
    const id = setTimeout(() => purgeTrash(Date.now()), Math.max(0, Math.min(...trash.map((x) => x.until)) - Date.now()) + 50);
    return () => clearTimeout(id);
  }, [trash]);
  // Щоденний вхід: +5 хв у банк безкоштовних хвилин.
  useEffect(() => {
    setState((s) => visit(s, Date.now()));
  }, []);
  useEffect(() => {
    // ?demo=1 вмикає ліміти й кнопки для запису відео, ?demo=0 вимикає.
    const demo = new URLSearchParams(window.location.search).get("demo");
    if (demo !== null) setState({ demo: demo !== "0" });
  }, []);
  // Без слухача дотиків Safari на iPhone не показує стан «натиснуто».
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);
  useEffect(unlockSound, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => show, [show]);
  return (
    <ToastContext.Provider value={value}>
    <Motion>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(7rem+env(safe-area-inset-bottom,0px))] z-[100] mx-auto flex max-w-[420px] justify-center px-4">
        <AnimatePresence>
        {toast && (
          <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12, transition: { duration: 0.25 } }} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-app shadow-xl">
            <span>{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                className="pointer-events-auto -my-2 shrink-0 py-2 font-extrabold underline"
                onClick={() => {
                  toast.action?.run();
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            )}
          </m.div>
        )}
        </AnimatePresence>
      </div>
    </Motion>
    </ToastContext.Provider>
  );
}
