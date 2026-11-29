import { check, fail, text } from "@/lib/server/guard";
import { generate } from "@/lib/server/gemini";
import { readLines, readNames } from "@/lib/server/input";
import { chatPrompt, transcriptBlock } from "@/lib/server/prompts";

export const maxDuration = 200;

export async function POST(request: Request) {
  const blocked = check(request, "chat");
  if (blocked) return blocked;
  try {
    const body = await request.json();
    const lines = readLines(body.lines);
    const question = text(body.question, 500).trim();
    if (!lines.length || !question) return fail("bad_request", 400);
    const history = (Array.isArray(body.history) ? body.history.slice(-8) : [])
      .map((m: { role?: string; text?: string }) => `${m.role === "user" ? "User" : "Assistant"}: ${text(m.text, 1500)}`)
      .join("\n");
    const answer = await generate(chatPrompt({ transcript: transcriptBlock(lines, readNames(body.names)), context: text(body.context, 2000), history, question }));
    return Response.json({ answer: answer.trim() });
  } catch (e) {
    return fail(e instanceof Error && e.message === "config" ? "config" : "server", 502);
  }
}
