// Модель нотатки зі специфікації (poc-spec.md, розділ 3).
// Один набір стилів для квізу, «Нової нотатки» й аркуша «Стиль».
export const templates = ["meeting", "lecture", "interview", "call", "recap"] as const;
export type Template = (typeof templates)[number];

export type Speaker = { id: string; name: string };
// w - час початку кожного слова в секундах (з розшифровки).
export type Line = { speaker: string; start: number; end: number; text: string; w?: number[] };
// due - як сказано; dueDate - дата YYYY-MM-DD, якщо строк назвали; at - секунда, де дали завдання.
// edited і removed - правки людини.
export type ActionItem = { owner: string; task: string; due: string; dueDate?: string; at?: number; edited?: boolean; removed?: boolean };
export type OwnTask = ActionItem & { id: string };
export type Moment = { at: number; title: string; detail: string };
export type ChatMessage = { role: "user" | "assistant"; text: string };
export type Suggestion = { question: string; answer?: string };

export type Note = {
  id: string;
  title: string;
  emoji: string;
  createdAt: string;
  durationSec: number;
  language: string;
  context: string;
  template: Template;
  speakers: Speaker[];
  transcript: Line[];
  notes: { overview: string; timeline?: Moment[]; custom?: string; keyPoints?: string[]; decisions: string[]; actionItems: ActionItem[]; openQuestions: string[] };
  chat: ChatMessage[];
  letter?: string; // лист після зустрічі
  renamed?: boolean; // назву дала людина: «Переписати» її не змінює
  // Запис оброблено не весь: повна тривалість у секундах (0 - невідома).
  cutFrom?: number;
  audioType?: string; // є локальна копія аудіо в IndexedDB під id нотатки
  // Після «Переписати»: стиль і мова підсумку (language лишається мовою запису).
  style?: Template;
  notesLanguage?: string;
  // audioUrl, attribution і готові відповіді - лише в заготовленому прикладі.
  isExample?: boolean;
  audioUrl?: string;
  attribution?: string;
  suggestions?: Suggestion[];
  followUp?: Suggestion;
  // Заготовлені відповіді моделі для прикладу, ключ «стиль:мова».
  variants?: Record<string, { title: string; notes: Note["notes"] }>;
  askUk?: { suggestions: Suggestion[]; followUp: Suggestion };
};
