"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { en, type Dictionary } from "@/i18n/en";
import { uk } from "@/i18n/uk";
import { setState, useStore } from "@/lib/store";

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

const ToastContext = createContext<(text: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function Providers({ children }: { children: React.ReactNode }) {
  const { lang } = useStore();
  const [toast, setToast] = useState("");
  const hide = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((text: string) => {
    setToast(text);
    clearTimeout(hide.current);
    hide.current = setTimeout(() => setToast(""), 2800);
  }, []);
  useEffect(() => {
    // ?demo=1 вмикає ліміти й кнопки для запису відео, ?demo=0 вимикає.
    const demo = new URLSearchParams(window.location.search).get("demo");
    if (demo !== null) setState({ demo: demo !== "0" });
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => show, [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] mx-auto flex max-w-[420px] justify-center px-4">
        {toast && <div className="w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-app shadow-xl">{toast}</div>}
      </div>
    </ToastContext.Provider>
  );
}
