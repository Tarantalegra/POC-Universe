import { check, fail, text } from "@/lib/server/guard";
import { generate } from "@/lib/server/gemini";
import { readLines, readNames } from "@/lib/server/input";
import { languageName, notesPrompt, notesSchema, styles } from "@/lib/server/prompts";

export const maxDuration = 200;

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);

export async function POST(request: Request) {
  const blocked = check(request, "notes");
  if (blocked) return blocked;
  try {
    const body = await request.json();
    const lines = readLines(body.lines);
    if (!lines.length) return fail("no_speech", 422);
    const style = styles[text(body.style, 20) as keyof typeof styles] ?? styles.general;
    const prompt = notesPrompt({
      lines,
      names: readNames(body.names),
      context: text(body.context, 2000),
      style,
      custom: text(body.custom, 500),
      language: languageName(text(body.language, 8)),
    });
    const out = JSON.parse(await generate(prompt, { schema: notesSchema }));
    return Response.json({
      title: text(out.title, 120) || "Note",
      emoji: [...text(out.emoji, 16)].slice(0, 2).join("") || "📝",
      notes: {
        overview: text(out.overview, 3000),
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
