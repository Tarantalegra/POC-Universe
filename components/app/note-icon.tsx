"use client";
// Значок нотатки: об'ємна планета свого кольору за типом запису, з відблиском і зірочкою.
import { useId } from "react";
import { GraduationCap, Mic, Phone, Users, Zap } from "lucide-react";
import { cn } from "cn";
import { brand } from "@/brand";
import type { Template } from "@/lib/types";

const glyphs = { meeting: Users, lecture: GraduationCap, interview: Mic, call: Phone, recap: Zap };
const ring = "M 4 36.5 C 8 43.5, 26 39.5, 41 31.5 S 60 15.5, 53.5 14";

export function NoteIcon({ type, className, order = 0 }: { type: Template; className?: string; order?: number }) {
  const id = useId().replace(/:/g, "");
  const kind = type in glyphs ? type : "meeting";
  const [shine, light, shade, night] = brand.planets[kind];
  const Glyph = glyphs[kind];
  // Щоб планети в списку не блищали одночасно.
  const delay = { animationDelay: `${(order % 5) * 0.9}s` };
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" className={cn("size-14 shrink-0 overflow-visible", className)}>
      <defs>
        <radialGradient id={`${id}body`} cx="0.32" cy="0.26" r="0.82">
          <stop offset="0" stopColor={shine} />
          <stop offset="0.28" stopColor={light} />
          <stop offset="0.72" stopColor={shade} />
          <stop offset="1" stopColor={night} />
        </radialGradient>
        <radialGradient id={`${id}air`}>
          <stop offset="0.68" stopColor={light} stopOpacity="0.55" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}ring`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={shade} />
          <stop offset="0.45" stopColor={shine} />
          <stop offset="1" stopColor={light} />
        </linearGradient>
        <linearGradient id={`${id}beam`}>
          <stop offset="0" stopColor={shine} stopOpacity="0" />
          <stop offset="0.5" stopColor={shine} stopOpacity="0.75" />
          <stop offset="1" stopColor={shine} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}ball`}>
          <circle cx="28" cy="28" r="20" />
        </clipPath>
      </defs>
      <circle cx="28" cy="28" r="28" fill={`url(#${id}air)`} />
      {/* Дальня половина кільця ховається за планетою. */}
      <path d="M 4 36.5 C 0 29.5, 12 20.5, 28 15.5 S 51 8.5, 53.5 14" fill="none" stroke={shade} strokeWidth="1.6" opacity="0.8" />
      <circle cx="28" cy="28" r="20" fill={`url(#${id}body)`} />
      <g clipPath={`url(#${id}ball)`}>
        <g fill="none" stroke={shine} opacity="0.16" transform="rotate(-24 28 28)">
          <path d="M 4 19 Q 28 27 52 17" strokeWidth="3.5" />
          <path d="M 4 33 Q 28 44 52 31" strokeWidth="2" />
          <path d="M 4 41 Q 28 50 52 40" strokeWidth="4" />
        </g>
        <ellipse cx="20" cy="17" rx="10" ry="6" fill={shine} opacity="0.55" transform="rotate(-32 20 17)" />
        <path d="M 46 20 A 20 20 0 0 1 24 47.5" fill="none" stroke={light} strokeWidth="1.6" opacity="0.85" />
        <rect className="planet-glint" style={delay} x="-16" y="0" width="12" height="56" fill={`url(#${id}beam)`} />
      </g>
      <Glyph x="18" y="18" width="20" height="20" strokeWidth={2.3} color={night} opacity={0.45} transform="translate(0.8 1.2)" />
      <Glyph x="18" y="18" width="20" height="20" strokeWidth={2.3} color={shine} />
      <path d={ring} fill="none" stroke={`url(#${id}ring)`} strokeWidth="2.2" strokeLinecap="round" />
      <path className="planet-twinkle" style={delay} d="M 47 3 Q 48 8.5 53.5 9.5 Q 48 10.5 47 16 Q 46 10.5 40.5 9.5 Q 46 8.5 47 3 Z" fill={shine} />
    </svg>
  );
}
