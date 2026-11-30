"use client";
// «Про тебе», статистика, стиль за замовчуванням і словник.
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "cn";
import { CountUp } from "@/components/app/count-up";
import { Avatar } from "@/components/app/avatar";
import { card, field, Pills } from "@/components/app/kit";
import { useT, useToast } from "@/components/app/providers";
import { dictionary } from "@/config";
import { smallImage } from "@/lib/avatar";
import { tpl } from "@/lib/format";
import { setState, useStore } from "@/lib/store";
import { noteRows, ownRows } from "@/lib/tasks";
import { templates } from "@/lib/types";

const group = "pt-3 pb-2 text-xs font-bold text-mute";

export function About() {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const p = t.profile;
  const setProfile = (patch: Partial<typeof s.profile>) => setState((cur) => ({ profile: { ...cur.profile, ...patch } }));
  return (
    <div className={cn(card, "flex shrink-0 items-center gap-3 p-3")}>
      <div className="grid justify-items-center gap-1">
        <label className="cursor-pointer rounded-full focus-within:outline-2 focus-within:outline-brand">
          <Avatar className="size-16 text-2xl" />
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={p.photo}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) smallImage(file).then((avatar) => setProfile({ avatar }), () => toast(p.photoFailed));
            }}
          />
        </label>
        {s.profile.avatar ? (
          <button type="button" className="text-xs text-mute underline" onClick={() => setProfile({ avatar: "" })}>{p.photoRemove}</button>
        ) : (
          <span className="text-xs text-mute" aria-hidden="true">{p.photoShort}</span>
        )}
      </div>
      <label className="grid min-w-0 flex-1 gap-1 text-[0.8125rem] font-semibold text-mute">
        {p.name}
        <input className={field} maxLength={40} autoComplete="given-name" value={s.profile.name} placeholder={p.namePh} onChange={(e) => setProfile({ name: e.target.value })} />
      </label>
    </div>
  );
}

export function Stats() {
  const t = useT();
  const s = useStore();
  const seconds = s.notes.reduce((sum, n) => sum + n.durationSec, 0);
  const done = [...ownRows(s), ...s.notes.flatMap((n) => noteRows(n, s))].filter((r) => r.done).length;
  const hours = seconds >= 3600;
  const items = [
    { value: <CountUp value={s.notes.length} />, label: t.profile.statNotes },
    { value: hours ? (seconds / 3600).toFixed(1) : <CountUp value={Math.round(seconds / 60)} />, label: hours ? t.profile.statHours : t.profile.statMinutes },
    { value: <CountUp value={done} />, label: t.profile.statTasks },
  ];
  return (
    <dl className="mt-2 grid shrink-0 grid-cols-3 gap-2">
      {items.map((x) => (
        <div key={x.label} className={cn(card, "flex flex-col-reverse items-center px-1.5 py-2.5 text-center")}>
          <dt className="text-xs leading-tight text-mute">{x.label}</dt>
          <dd className="text-2xl font-extrabold tabular-nums text-brand">{x.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Preferences() {
  const t = useT();
  const s = useStore();
  const [term, setTerm] = useState("");
  const p = t.profile;
  const add = () => {
    // Кілька слів можна вставити через кому.
    const next = term.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    if (next.length) setState((cur) => ({ terms: [...new Set([...cur.terms, ...next])].slice(0, dictionary.maxTerms) }));
    setTerm("");
  };
  return (
    <>
      <section className="panel mt-4 shrink-0 px-3.5 pb-3">
      <h2 className={group}>{p.style}</h2>
      <Pills label={p.style} value={s.template} onChange={(template) => setState({ template })} options={templates.map((v) => ({ value: v, label: t.templates[v] }))} />
      <p className="mt-1.5 text-xs text-mute">{p.styleHint}</p>
      </section>
      <section className="panel mt-2.5 shrink-0 px-3.5 pb-3">
      <h2 className={group}>{p.dictionary}</h2>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input className={field} maxLength={dictionary.maxLength} value={term} onChange={(e) => setTerm(e.target.value)} placeholder={p.termPh} aria-label={p.dictionary} />
        <button type="submit" aria-label={p.termAdd} className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
          <Plus className="size-5" />
        </button>
      </form>
      {s.terms.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {s.terms.map((x) => (
            <li key={x}>
              <button type="button" aria-label={tpl(p.termRemove, { term: x })} className="flex items-center gap-1 rounded-full bg-brand-dim px-3 py-1.5 text-[0.8125rem] font-semibold text-brand-soft" onClick={() => setState((cur) => ({ terms: cur.terms.filter((v) => v !== x) }))}>
                {x} <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1.5 text-xs text-mute">{p.dictionaryHint}</p>
      </section>
    </>
  );
}
