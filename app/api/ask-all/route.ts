// Питання по всіх нотатках людини: вони приходять із браузера, на сервері нічого не лишається.
import { check, fail, text, serviceFail } from "@/lib/server/guard";
import { models } from "@/config";
import { generate } from "@/lib/server/gemini";
import { askAllPrompt } from "@/lib/server/prompts";

export const maxDuration = 300;

export async function POST(request: Request) {
  const blocked = check(request, "chat");
  if (blocked) return blocked;
  try {
    const body = await request.json();
    const question = text(body.question, 500).trim();
    let size = 0;
    const recordings = (Array.isArray(body.notes) ? body.notes.slice(0, 100) : []).map((n: Record<string, unknown>, i: number) => {
      const summary = text(n?.summary, 6000);
      const transcript = text(n?.transcript, 200_000);
      // Спільна межа: коли місця мало, лишаємо підсумок без розшифровки.
      const full = size + transcript.length <= 250_000 ? transcript : "";
      size += summary.length + full.length;
      return `=== #${i + 1}: ${text(n?.title, 120)} (${text(n?.date, 10)}) ===\n${summary}${full ? `\nTranscript:\n${full}` : ""}`;
    });
    if (!recordings.length || !question) return fail("bad_request", 400);
    const history = (Array.isArray(body.history) ? body.history.slice(-8) : [])
      .map((m: { role?: string; text?: string }) => `${m.role === "user" ? "User" : "Assistant"}: ${text(m.text, 1500)}`)
      .join("\n");
    const answer = await generate(askAllPrompt({ recordings: recordings.join("\n\n").slice(0, 400_000), history, question }), { chain: models.chat });
    return Response.json({ answer: answer.trim() });
  } catch (e) {
    return serviceFail(e);
  }
}
