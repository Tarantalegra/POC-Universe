// Telegram без бази: чат знаходимо за кодом з /start, а браузеру віддаємо підписаний номер чату,
// тож надіслати можна лише в той чат, який людина підключила сама.
import { createHmac, timingSafeEqual } from "node:crypto";

export const token = () => process.env.TELEGRAM_BOT_TOKEN?.trim() || "";

export async function telegram<T>(method: string, body: object = {}): Promise<T> {
  const key = token();
  if (!key) throw new Error("config");
  const res = await fetch(`https://api.telegram.org/bot${key}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    // Адресу з токеном у журнал не пишемо.
    console.error("telegram", method, res.status);
    throw new Error(res.status === 403 ? "forbidden" : "server");
  }
  return data.result as T;
}

export const sign = (chat: number) => createHmac("sha256", token()).update(`chat:${chat}`).digest("base64url");

export function verify(chat: number, signature: string) {
  const expected = Buffer.from(sign(chat));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

// Кольорового тексту боти не вміють: заголовок («# …») - жирний із жовтим квадратиком, **…** - жирний.
export function html(text: string) {
  const bold = (value: string) => value.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>");
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .split("\n")
    .map((line) => (/^#{1,6} /.test(line) ? `🟨 <b>${line.replace(/^#{1,6} /, "").replace(/\*\*/g, "")}</b>` : bold(line)))
    .join("\n");
}

// Повідомлення Telegram - до 4096 знаків: ділимо по абзацах і рядках.
export function chunks(text: string, size = 3800) {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > size) {
    let cut = rest.lastIndexOf("\n", size);
    if (cut < size / 2) cut = size;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}
