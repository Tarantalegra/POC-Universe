// Модель нотатки зі специфікації (poc-spec.md, розділ 3).
export type Template = "meeting" | "lecture" | "interview" | "call" | "general";

export type Speaker = { id: string; name: string };
export type Line = { speaker: string; start: number; end: number; text: string };
export type ActionItem = { owner: string; task: string; due: string };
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
  notes: { overview: string; keyPoints?: string[]; decisions: string[]; actionItems: ActionItem[]; openQuestions: string[] };
  chat: ChatMessage[];
  // audioUrl, attribution і готові відповіді - лише в заготовленому прикладі.
  isExample?: boolean;
  audioUrl?: string;
  attribution?: string;
  suggestions?: Suggestion[];
  followUp?: Suggestion;
};
