// Монолог приходить однією реплікою на весь запис. Ділимо її на абзаци по кілька речень,
// кожен зі своїм часом: так розшифровку зручно читати, а хід розмови має на що посилатися.
import type { Line } from "./types";

const MAX = 600; // знаків в одному абзаці

export function splitLine(line: Line): Line[] {
  if (line.text.length <= MAX * 1.5) return [line];
  const words = line.text.split(/\s+/).filter(Boolean);
  const parts: string[][] = [[]];
  let size = 0;
  for (const word of words) {
    const part = parts[parts.length - 1];
    // Після MAX чекаємо кінця речення; якщо його довго нема, ріжемо між словами.
    if (part.length && size >= MAX && (/[.!?…]["»”)]?$/.test(part[part.length - 1]) || size >= MAX * 2)) {
      parts.push([]);
      size = 0;
    }
    parts[parts.length - 1].push(word);
    size += word.length + 1;
  }
  let before = 0;
  // Час початку абзацу: з розшифровки по словах, а без неї - пропорційно кількості слів.
  const at = (index: number) => line.w?.[index] ?? line.start + ((line.end - line.start) * index) / words.length;
  return parts.map((part) => {
    const from = before;
    before += part.length;
    return {
      speaker: line.speaker,
      start: from === 0 ? line.start : Math.floor(at(from)),
      end: before >= words.length ? line.end : Math.floor(at(before)),
      text: part.join(" "),
      ...(line.w ? { w: line.w.slice(from, before) } : {}),
    };
  });
}
