import { check, fail, text, serviceFail } from "@/lib/server/guard";
import { generate } from "@/lib/server/gemini";
import { readLines, readNames } from "@/lib/server/input";
import { languageName, notesPrompt, notesSchema, styles } from "@/lib/server/prompts";
import { readSpeakers, withNames } from "@/lib/server/speakers";

export const maxDuration = 300;

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);

// Інколи модель все одно повертає HTML-таблицю: переводимо її в Markdown.
function toMarkdown(value: string) {
  if (!/<(table|tr|ul|ol|li|p|br)\b/i.test(value)) return value;
  return value
    .replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_, row: string) => {
      const cells = [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => m[1].replace(/\s+/g, " ").trim());
      const head = /<th\b/i.test(row) ? `\n|${cells.map(() => " --- ").join("|")}|` : "";
      return `\n| ${cells.join(" | ")} |${head}`;
    })
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<(br|\/p|\/h\d)\s*\/?>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// «1:02:05» або «23:17» → секунди; -1, якщо часу немає.
function toSeconds(value: unknown) {
  const parts = /(\d{1,3}(?::\d{1,2}){1,2})/.exec(text(value, 20))?.[1].split(":").map(Number);
  return parts ? parts.reduce((sum, p) => sum * 60 + p, 0) : -1;
}

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

function tasks(value: unknown, end: number) {
  return (Array.isArray(value) ? value : [])
    .map((a: Record<string, unknown>) => {
      const at = toSeconds(a.at);
      const dueDate = text(a.dueDate, 10);
      return {
        owner: text(a.owner, 100),
        task: text(a.task, 500),
        due: text(a.due, 100),
        ...(isDate(dueDate) ? { dueDate } : {}),
        ...(at >= 0 && at <= end + 5 ? { at } : {}),
      };
    })
    .filter((a) => a.task);
}

// Пункти ходу розмови; час поза записом відкидаємо.
function moments(value: unknown, end: number) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 100)
    .map((m: Record<string, unknown>) => {
      return { at: toSeconds(m.at), title: text(m.title, 300), detail: text(m.detail, 800) };
    })
    .filter((m) => m.title && m.at >= 0 && m.at <= end + 5)
    .sort((a, b) => a.at - b.at);
}

export async function POST(request: Request) {
  const blocked = check(request, "notes");
  if (blocked) return blocked;
  try {
    const body = await request.json();
    const lines = readLines(body.lines);
    if (!lines.length) return fail("no_speech", 422);
    const requested = text(body.style, 20);
    const style = Object.hasOwn(styles, requested) ? (requested as keyof typeof styles) : "meeting";
    const custom = text(body.custom, 500).trim();
    const recordedOn = text(body.recordedOn, 10);
    const end = Math.max(...lines.map((l) => l.end));
    const prompt = notesPrompt({
      recordedOn: isDate(recordedOn) ? recordedOn : "",
      lines,
      names: readNames(body.names),
      context: text(body.context, 2000),
      style,
      custom,
      language: languageName(text(body.language, 8)),
    });
    const raw = JSON.parse(await generate(prompt, { schema: notesSchema({ lines, style, custom }) }));
    const speakers = readSpeakers(raw.speakers);
    const out = withNames(raw, speakers);
    return Response.json({
      speakers,
      title: text(out.title, 120) || "Note",
      emoji: [...text(out.emoji, 16)].slice(0, 2).join("") || "📝",
      notes: {
        overview: text(out.overview, 3000),
        timeline: moments(out.timeline, end),
        ...(custom ? { custom: toMarkdown(text(out.custom, 8000)) } : {}),
        keyPoints: strings(out.keyPoints),
        decisions: strings(out.decisions),
        actionItems: tasks(out.actionItems, end),
        openQuestions: strings(out.openQuestions),
      },
      suggestions: strings(out.suggestions).slice(0, 3),
    });
  } catch (e) {
    return serviceFail(e);
  }
}
