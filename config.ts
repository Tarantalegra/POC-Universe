// Числа продукту. Ціни - приклад до юніт-економіки.
export const limits = {
  firstDay: { nowMin: 5, laterMin: 10 },
  nextDays: { nowMin: 5, laterMin: 5 },
  refillHours: 5,
  bankMaxMin: 60, // стеля банку хвилин
  loginBonusMin: 5, // +5 хв за щоденний вхід
  missPenaltyMin: 10, // 3-й і 4-й день без входу знімають по 10 хв
  warnBeforeMin: 15, // за скільки хвилин до згоряння попереджаємо в Telegram і на пошту
};

// Платний план (варіант Б, 02.12): 20 год на 30 днів, 10 + 10; Pro - 100 год.
export const paid = { cycleDays: 30, firstHalfHours: 10, secondHalfHours: 10, secondHalfDay: 15, proHours: 100 };

// Ціни - приклад до юніт-економіки (рядки лише для показу, реального списання нема).
export const pricing = {
  weekly: { price: "$8.99", trialDays: 3 },
  monthly: { first: "$12.99", then: "$15.99" },
  yearly: { price: "$79.99" },
  pro: { price: "$39.99", hours: 100 },
  lifetime: { price: "$149.99" },
  packs: [
    { id: "p30", min: 30, price: "$1.99" },
    { id: "p60", min: 60, price: "$3.49" },
  ],
  firstDay: { min: 60, price: "$1.99" }, // вхід першого дня
};
export type PlanId = "weekly" | "monthly" | "yearly" | "pro" | "lifetime";
export const planIds: PlanId[] = ["weekly", "monthly", "yearly", "pro", "lifetime"];

// Ще не збудовано: кнопки сховані, доки не з'явиться сама функція.
export const features = { google: false };

// Google Drive: ключі створює Гліб у Google Cloud (див. .env.example). Без них кнопки «З Google Drive» нема.
export const drive = { clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "", apiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY ?? "" };

// Формати, які приймає розшифровка (список AssemblyAI, 30.11; 3GP у ньому нема, але відео там перелічені не всі).
// Тип потрібен, коли телефон віддає файл без нього або з незвичним (голосові з Telegram, диктофони).
export const uploadTypes: Record<string, string> = {
  "3ga": "audio/3gpp", "8svx": "audio/8svx", aac: "audio/aac", ac3: "audio/ac3", aif: "audio/aiff", aiff: "audio/aiff", alac: "audio/alac", amr: "audio/amr", ape: "audio/ape", au: "audio/basic", dss: "audio/dss", flac: "audio/flac", m4a: "audio/mp4", m4b: "audio/mp4", m4p: "audio/mp4", m4r: "audio/mp4", mp2: "audio/mpeg", mp3: "audio/mpeg", mpga: "audio/mpeg", ogg: "audio/ogg", oga: "audio/ogg", mogg: "audio/ogg", opus: "audio/ogg", qcp: "audio/qcelp", tta: "audio/tta", voc: "audio/voc", wav: "audio/wav", wma: "audio/x-ms-wma", wv: "audio/wavpack",
  "3gp": "video/3gpp", flv: "video/x-flv", m2ts: "video/mp2t", m4v: "video/mp4", mov: "video/quicktime", mp4: "video/mp4", mts: "video/mp2t", mxf: "video/mxf", ts: "video/mp2t", webm: "video/webm",
};
// Найуживаніші - для підказки біля кнопки.
export const uploadFormats = ["MP3", "M4A", "WAV", "OGG", "OPUS", "AMR", "MP4", "MOV", "WEBM"];

// Словник із профілю: імена й терміни для розпізнавання.
export const dictionary = { maxTerms: 80, maxLength: 60 };

// Добова межа на весь сайт, щоб перевірки не з'їли квоти й кредити. Доба - за UTC.
// Числа можна змінити змінними DAILY_TRANSCRIBE_SEC і DAILY_GEMINI_REQUESTS без правки коду.
// savesPerDay: лічильник пишеться в Blob, а на безкоштовному плані записів на місяць мало.
export const daily = { transcribeSec: 36_000, geminiRequests: 300, savesPerDay: 30 };

// Захист публічного демо (сервер і браузер).
export const guard = {
  maxAudioMin: 120, // довший запис обрізається при розшифровці
  maxDirectBytes: 4_000_000, // менші файли йдуть прямо в /api/transcribe, більші - через Blob
  maxFileBytes: 200_000_000,
  perHour: { transcribe: 12, notes: 30, chat: 60, upload: 12, telegramLink: 200, telegramSend: 20 }, // на одну IP-адресу
};

// Безкоштовний рівень Gemini (30.11, AI Studio проєкту): flash-lite 500 запитів на добу, 3.8-flash - 20.
// 30.11 3.8-flash тричі поспіль не відповів (двічі понад 120 с, раз 503), тому вона лише запасна.
// gemini-3.5-flash (рахується як 3.6-flash, 20 запитів на добу) - перша лише для нотаток, поки квота є.
const lite = { model: "gemini-3.5-flash-lite", thinking: "medium" }; // без thinking губить задачі
const big = { model: "gemini-3.8-flash" };

export const models = {
  stt: ["assemblyai-stt-3-7", "universal-2"],
  // Спроби по черзі з лімітом часу; разом із надбавкою за довжину вкладаються в 300 с функції.
  notes: [{ model: "gemini-3.5-flash", timeoutSec: 30 }, { ...lite, timeoutSec: 35 }, { ...big, timeoutSec: 25 }, { ...lite, timeoutSec: 40 }],
  chat: [{ ...lite, timeoutSec: 30 }, { ...big, timeoutSec: 40 }, { ...lite, timeoutSec: 45 }],
};
