// Єдине місце для назви, слогана, логотипа, кольорів, шрифтів і заокруглень.
// Кольори потрапляють у CSS як змінні --b-* (brandCssVars), компоненти беруть їх лише звідти.
import { Wix_Madefor_Text } from "next/font/google";

// Один шрифт для заголовків і тексту.
const font = Wix_Madefor_Text({ subsets: ["latin", "cyrillic"], variable: "--font-body-face" });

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
    // Золото з емблеми.
    brand: "#deac55",
    "brand-soft": "#f6d283",
    "brand-dim": "rgba(222,172,85,.15)",
    "brand-glow": "rgba(222,172,85,.34)",
    "on-brand": "#1a1204",
    ok: "#4cc38a",
    danger: "#ff5d5d",
    overlay: "rgba(0,0,0,.6)",
    google: "#4285f4",
    white: "#ffffff",
    // Для системного режиму «підвищений контраст».
    "mute-strong": "#cfcabf",
    "line-strong": "#77747f",
  },
  speakerColors: ["#deac55", "#ff8a5c", "#7fd1ae", "#b9a4ff", "#6cc4ff", "#ff9ec4"],
  radius: { base: "16px", card: "18px", sheet: "28px" },
  // Емблема: повна (знак і назва) там, де є місце, і знак «TT» там, де тісно. Значки вкладки: app/icon.png.
  logo: {
    full: { src: "/brand/logo-full.webp", width: 660, height: 313 },
    mark: { src: "/brand/logo-mark.webp", width: 256, height: 256 },
    appIcon: "/brand/app-icon.png",
  },
  // Фон застосунку (Unsplash, ліцензія Unsplash) і його яскравість.
  background: { src: "/space-gold.webp", opacity: 0.75 },
  // Значки нотаток - маленькі планети: [відблиск, світлий бік, тінь, ніч] за типом запису.
  planets: {
    meeting: ["#fff3cf", "#e6b455", "#8a5616", "#1d1004"],
    lecture: ["#ffe2cc", "#e08a52", "#7e3216", "#1f0a03"],
    interview: ["#ffdde0", "#d46b7c", "#6c1f37", "#1a050d"],
    call: ["#eef6d2", "#a9b85a", "#47531a", "#0f1304"],
    recap: ["#e4f0ff", "#8fa6c9", "#35466b", "#080d19"],
  },
  fontClassName: font.variable,
};

export function brandCssVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(brand.colors)) vars[`--b-${k}`] = v;
  for (const [k, v] of Object.entries(brand.radius)) vars[`--b-radius-${k}`] = v;
  vars["--b-space"] = `url(${brand.background.src})`;
  vars["--b-space-opacity"] = String(brand.background.opacity);
  return vars;
}
