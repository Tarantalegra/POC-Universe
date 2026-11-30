// Єдине місце для назви, слогана, логотипа, кольорів, шрифтів і заокруглень.
// Кольори потрапляють у CSS як змінні --b-* (brandCssVars), компоненти беруть їх лише звідти.
import { Inter, Manrope } from "next/font/google";

const headingFont = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-heading-face" });
const bodyFont = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-body-face" });

export const brand = {
  name: "LetThem Note",
  fullName: "LetThem Note - AI Note Taker",
  slogan: {
    en: "Let them talk. You get the notes.",
    uk: "Хай говорять. Нотатки - твої.",
  },
  telegramBot: "LetThemNoteBot",
  colors: {
    bg: "#08080a",
    app: "#0b0b0d",
    card: "#17171b",
    card2: "#1f1f24",
    line: "#2a2a31",
    ink: "#f4f1ea",
    mute: "#9a958a",
    brand: "#f5c542",
    "brand-soft": "#ffdf7a",
    "brand-dim": "rgba(245,197,66,.14)",
    "brand-glow": "rgba(245,197,66,.35)",
    "on-brand": "#1a1400",
    ok: "#4cc38a",
    danger: "#ff5d5d",
    overlay: "rgba(0,0,0,.6)",
    google: "#4285f4",
    white: "#ffffff",
    // Для системного режиму «підвищений контраст».
    "mute-strong": "#cfcabf",
    "line-strong": "#77747f",
  },
  speakerColors: ["#f5c542", "#ff8a5c", "#7fd1ae", "#b9a4ff", "#6cc4ff", "#ff9ec4"],
  radius: { base: "16px", card: "18px", sheet: "28px" },
  // Смужки логотипа на полотні 16×16: [x, y, ширина, висота].
  logoBars: [
    [1.5, 6, 2, 4],
    [5, 3, 2, 10],
    [8.5, 1, 2, 14],
    [12, 5, 2, 6],
  ],
  fontClassName: `${headingFont.variable} ${bodyFont.variable}`,
};

export function brandCssVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(brand.colors)) vars[`--b-${k}`] = v;
  for (const [k, v] of Object.entries(brand.radius)) vars[`--b-radius-${k}`] = v;
  return vars;
}
