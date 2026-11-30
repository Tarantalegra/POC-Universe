import { check, fail, text } from "@/lib/server/guard";
import { chunks, html, telegram, token, verify } from "@/lib/server/telegram";

// Довга розшифровка йде кількома повідомленнями.
export const maxDuration = 120;

export async function POST(request: Request) {
  const blocked = check(request, "telegramSend");
  if (blocked) return blocked;
  try {
    if (!token()) return fail("config", 500);
    const body = await request.json();
    const chat = Number(body.chat);
    // Розшифровка двогодинного запису - близько 150 тис. знаків.
    const message = text(body.text, 200_000);
    if (!Number.isSafeInteger(chat) || !message.trim()) return fail("bad_request", 400);
    if (!verify(chat, text(body.sig, 100))) return fail("forbidden", 403);
    for (const part of chunks(message)) await telegram("sendMessage", { chat_id: chat, text: html(part), parse_mode: "HTML", link_preview_options: { is_disabled: true } });
    return Response.json({ ok: true });
  } catch (e) {
    // forbidden: людина заблокувала бота.
    return e instanceof Error && e.message === "forbidden" ? fail("forbidden", 403) : fail("server", 502);
  }
}
