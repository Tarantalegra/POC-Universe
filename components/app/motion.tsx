"use client";
// Motion потрібен там, де CSS не вміє: елемент зникає плавно, а сусіди переїжджають на його місце.
import { domMax, LazyMotion, MotionConfig } from "motion/react";

const ease = [0.33, 0.85, 0.25, 1] as const; // як --smooth у globals.css

// Спільне для рядків списків (всередині AnimatePresence mode="popLayout").
export const listItem = {
  layout: "position" as const,
  // Спершу видно галочку й рядок гасне, потім сусіди їдуть на його місце: так вони не накладаються.
  transition: { layout: { duration: 0.4, delay: 0.28, ease } },
  exit: { opacity: 0, scale: 0.94, transition: { duration: 0.22, delay: 0.14, ease } },
};

export function Motion({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease }}>{children}</MotionConfig>
    </LazyMotion>
  );
}
