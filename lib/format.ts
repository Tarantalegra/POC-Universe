export const fmtTime = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

export const fmtCountdown = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export const tpl = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));

// У власних нотатках мова - код ("uk"), у прикладі - вже назва.
export const fmtLanguage = (value: string, lang: "en" | "uk") => {
  if (!/^[a-z]{2}(_[a-z]+)?$/i.test(value)) return value;
  try {
    const name = new Intl.DisplayNames([lang], { type: "language" }).of(value.slice(0, 2)) ?? value;
    return name.charAt(0).toUpperCase() + name.slice(1);
  } catch {
    return value;
  }
};

export const fmtDate = (iso: string, lang: "en" | "uk") =>
  new Intl.DateTimeFormat(lang === "uk" ? "uk-UA" : "en-GB", { day: "numeric", month: "short" }).format(new Date(iso));
