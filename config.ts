// Числа продукту. Ціни - приклад до юніт-економіки.
export const limits = {
  firstDay: { nowMin: 5, laterMin: 10 },
  nextDays: { nowMin: 5, laterMin: 5 },
  refillHours: 5,
};

export const pricing = {
  yearly: { perYear: "$59.99", perWeek: "$1.15" },
  monthly: { perMonth: "$12.99" },
  trialDays: 3,
  proMaxHours: 3,
};

// Ще не збудовано: кнопки сховані, доки не з'явиться сама функція.
export const features = { google: false };

export const uploadFormats = ["MP3", "M4A", "WAV", "MP4", "MOV"];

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

export const models = {
  stt: ["assemblyai-stt-3-7", "universal-2"],
  // Нотатки й чат: спроби по черзі з лімітом часу. 29.11 старші моделі віддавали 503,
  // тому одразу після основної йде швидка запасна.
  notes: [
    { model: "gemini-3.5-flash", timeoutSec: 20 },
    { model: "gemini-3.5-flash-lite", timeoutSec: 30, thinking: "medium" }, // без цього губить задачі
    { model: "gemini-3.8-flash", timeoutSec: 45 },
    { model: "gemini-3.5-flash", timeoutSec: 45 },
  ],
};
