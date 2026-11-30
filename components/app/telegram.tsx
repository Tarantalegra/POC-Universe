"use client";
// Підключення Telegram і надсилання підсумку. Якщо бота не налаштовано, нічого не показуємо.
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { api, postJson, Failure } from "@/lib/pipeline";
import { getState, setState, useStore } from "@/lib/store";
import { useT, useToast } from "./providers";

let known: Promise<string> | null = null;

export function useBot() {
  const [bot, setBot] = useState("");
  useEffect(() => {
    known ??= api<{ bot: string }>("/api/telegram").then(
      (r) => r.bot,
      () => {
        known = null;
        return "";
      },
    );
    void known.then(setBot);
  }, []);
  return bot;
}

const newCode = () => crypto.randomUUID().replace(/-/g, "");

// Доки є код без чату, питаємо сервер, чи людина вже натиснула «Start».
function useLinking() {
  const { telegramCode: code, telegram } = useStore();
  const toast = useToast();
  const t = useT();
  useEffect(() => {
    if (!code || telegram) return;
    let tries = 0;
    let gone = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      if (document.visibilityState === "visible") {
        tries++;
        try {
          const r = await postJson<{ linked: boolean; chat: number; sig: string; name: string }>("/api/telegram/link", { code });
          if (r.linked && getState().telegramCode === code) {
            setState({ telegram: { chat: r.chat, sig: r.sig, name: r.name }, telegramCode: "" });
            toast(t.telegram.linked);
          }
        } catch {}
      }
      // Перші дві хвилини часто, потім рідше й недовго.
      if (!gone && tries < 120) timer = setTimeout(ask, tries < 40 ? 3000 : 15000);
    };
    timer = setTimeout(ask, 3000);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [code, telegram, toast, t]);
}

const row = "flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-[15px]";

// Рядок «Підключити»: звичайне посилання, щоб телефон одразу відкрив Telegram.
function Connect({ bot, label }: { bot: string; label: string }) {
  const t = useT();
  const { telegramCode } = useStore();
  // Код готовий ще до натискання; зберігаємо його, лише коли людина пішла підключати.
  const [fresh] = useState(newCode);
  const code = telegramCode || fresh;
  return (
    <a className={row} href={`https://t.me/${bot}?start=${code}`} target="_blank" rel="noreferrer" onClick={() => setState({ telegramCode: code })}>
      <Send className="size-5 shrink-0 text-brand" /> {label}
      <span className="ml-auto text-right text-[13px] text-mute">{telegramCode ? t.telegram.waiting : t.telegram.connect}</span>
    </a>
  );
}

export function TelegramProfile() {
  const t = useT();
  const s = useStore();
  const bot = useBot();
  useLinking();
  if (!bot) return null;
  if (!s.telegram) return <Connect bot={bot} label={t.telegram.profile} />;
  return (
    <div className={row}>
      <Send className="size-5 shrink-0 text-brand" />
      <span className="grid">
        {t.telegram.profile}
        <span className="text-[13px] text-mute">{s.telegram.name}</span>
      </span>
      <button type="button" className="ml-auto py-1 text-[13px] text-mute underline" onClick={() => setState({ telegram: null, telegramCode: "" })}>{t.telegram.off}</button>
    </div>
  );
}

export function TelegramShare({ text }: { text: () => string }) {
  const t = useT();
  const s = useStore();
  const toast = useToast();
  const bot = useBot();
  const [busy, setBusy] = useState(false);
  useLinking();
  if (!bot) return null;
  if (!s.telegram) return <Connect bot={bot} label={t.telegram.send} />;
  const send = async () => {
    const chat = s.telegram!;
    setBusy(true);
    try {
      await postJson("/api/telegram/send", { chat: chat.chat, sig: chat.sig, text: text() });
      toast(t.telegram.sent);
    } catch (e) {
      // Бота заблокували або підпис застарів: підключаємо заново.
      if (e instanceof Failure && e.code === "forbidden") {
        setState({ telegram: null });
        toast(t.telegram.reconnect);
      } else toast(e instanceof Failure && e.code === "rate" ? t.processing.errors.rate : t.telegram.failed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" disabled={busy} className={`${row} disabled:opacity-60`} onClick={send}>
      <Send className="size-5 shrink-0 text-brand" /> {busy ? t.telegram.sending : t.telegram.send}
    </button>
  );
}
