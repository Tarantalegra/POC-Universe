// Чи налаштований бот і як він зветься (для посилання t.me).
import { telegram, token } from "@/lib/server/telegram";

export const dynamic = "force-dynamic";

let name = "";

export async function GET() {
  if (!token()) return Response.json({ bot: "" });
  try {
    name ||= (await telegram<{ username: string }>("getMe")).username;
  } catch {}
  return Response.json({ bot: name });
}
