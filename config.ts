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

export const uploadFormats = ["MP3", "M4A", "WAV", "MP4", "MOV"];
