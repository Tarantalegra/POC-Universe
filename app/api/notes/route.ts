import { check, fail, text } from "@/lib/server/guard";
import { generate } from "@/lib/server/gemini";
import { readLines, readNames } from "@/lib/server/input";
import { languageName, notesPrompt, notesSchema, styles } from "@/lib/server/prompts";

export const maxDuration = 200;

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

export async function POST(request: Request) {
  const blocked = check(request, "notes");
  if (blocked) return blocked;
  try {
    const body = await request.json();
    const lines = readLines(body.lines);
    if (!lines.length) return fail("no_speech", 422);
    const style = styles[text(body.style, 20) as keyof typeof styles] ?? styles.meeting;
    const custom = text(body.custom, 500).trim();
    const prompt = notesPrompt({
      lines,
      names: readNames(body.names),
      context: text(body.context, 2000),
      style,
      custom,
      language: languageName(text(body.language, 8)),
    });
    const out = JSON.parse(await generate(prompt, { schema: notesSchema(Boolean(custom)) }));
    return Response.json({
      title: text(out.title, 120) || "Note",
      emoji: [...text(out.emoji, 16)].slice(0, 2).join("") || "📝",
      notes: {
        overview: text(out.overview, 3000),
        ...(custom ? { custom: toMarkdown(text(out.custom, 8000)) } : {}),
        keyPoints: strings(out.keyPoints),
        decisions: strings(out.decisions),
        actionItems: (Array.isArray(out.actionItems) ? out.actionItems : [])
          .map((a: Record<string, unknown>) => ({ owner: text(a.owner, 100), task: text(a.task, 500), due: text(a.due, 100) }))
          .filter((a: { task: string }) => a.task),
        openQuestions: strings(out.openQuestions),
      },
      suggestions: strings(out.suggestions).slice(0, 3),
    });
  } catch (e) {
    return fail(e instanceof Error && e.message === "config" ? "config" : "server", 502);
  }
}
