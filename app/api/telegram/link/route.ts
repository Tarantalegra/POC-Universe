// Шукаємо серед останніх повідомлень боту «/start <код>» і повертаємо підписаний чат.
import { check, fail, text } from "@/lib/server/guard";
import { sign, telegram } from "@/lib/server/telegram";

type Update = { message?: { text?: string; chat: { id: number; type: string; first_name?: string; username?: string } } };

export async function POST(request: Request) {
  const blocked = check(request, "telegramLink");
  if (blocked) return blocked;
  try {
    const code = text((await request.json()).code, 64);
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(code)) return fail("bad_request", 400);
    const updates = await telegram<Update[]>("getUpdates", { offset: -100, allowed_updates: ["message"] });
    const message = updates.map((u) => u.message).find((m) => m?.chat.type === "private" && m.text === `/start ${code}`);
    if (!message) return Response.json({ linked: false });
    const { id, first_name, username } = message.chat;
    await telegram("sendMessage", { chat_id: id, text: "LetThem Note: ✓" }).catch(() => {});
    return Response.json({ linked: true, chat: id, sig: sign(id), name: first_name || username || "" });
  } catch (e) {
    return fail(e instanceof Error && e.message === "config" ? "config" : "server", 502);
  }
}
