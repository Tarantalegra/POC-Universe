import { check, fail, text, serviceFail } from "@/lib/server/guard";
import { models } from "@/config";
import { generate } from "@/lib/server/gemini";
import { readLines, readNames } from "@/lib/server/input";
import { chatPrompt, transcriptBlock } from "@/lib/server/prompts";

export const maxDuration = 300;

// Вигадані [0:0] прибираємо завжди, а з листа - всі таймкоди.
function cleanTimestamps(answer: string, letter: boolean) {
  const email = letter || /^\s*(\*\*)?(subject|тема)\s*(\*\*)?:/im.test(answer);
  const pattern = email ? /[ \t]*[[(]\d{1,3}:\d{1,2}(\s*[-,]\s*\d{1,3}:\d{1,2})*[\])]/g : /[ \t]*[[(]0:0{1,2}[\])]/g;
  const clean = answer.replace(pattern, "");
  // Лист копіюють і відкривають у пошті, тому без розмітки.
  return letter ? clean.replace(/\*\*/g, "") : clean;
}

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
    const answer = await generate(chatPrompt({ transcript: transcriptBlock(lines, readNames(body.names)), context: text(body.context, 2000), history, question }), { chain: models.chat });
    return Response.json({ answer: cleanTimestamps(answer.trim(), body.letter === true) });
  } catch (e) {
    return serviceFail(e);
  }
}
