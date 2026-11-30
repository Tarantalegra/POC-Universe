// Файли нотатки: PDF через друк браузера (кирилиця без вбудованих шрифтів) і DOCX без бібліотек.
import type { Dictionary } from "@/i18n/en";
import { capitalize, fmtDate, fmtTime } from "./format";
import { activeSpeakers, resolveSpeaker, speakerName } from "./notes";
import type { State } from "./store";
import { dueLabel } from "./tasks";
import type { Note } from "./types";

export type Block = { kind: "h1" | "h2" | "p" | "li"; text: string };

export function noteBlocks(note: Note, s: State, t: Dictionary): Block[] {
  const blocks: Block[] = [];
  const add = (kind: Block["kind"], text: string) => blocks.push({ kind, text });
  const section = (title: string, items: string[]) => {
    if (!items.length) return;
    add("h2", title);
    items.forEach((x) => add("li", x));
  };
  add("h1", note.title);
  add("p", `${fmtDate(note.createdAt, s.lang)} · ${fmtTime(note.durationSec)} · ${activeSpeakers(note, s).map((sp) => speakerName(note, sp.id, s, t)).join(", ")}`);
  if (note.notes.custom) note.notes.custom.split("\n").filter((x) => x.trim()).forEach((x) => add("p", x.replace(/\*\*|^#+\s*/g, "")));
  add("h2", t.note.overview);
  add("p", note.notes.overview);
  section(t.note.keyPoints, note.notes.keyPoints ?? []);
  section(t.note.decisions, note.notes.decisions);
  section(t.note.tasks, note.notes.actionItems.filter((a) => !a.removed).map((a) => [a.task, capitalize(a.owner), dueLabel(a, s.lang)].filter(Boolean).join(" - ")));
  section(t.note.openQuestions, note.notes.openQuestions);
  section(t.note.timeline, (note.notes.timeline ?? []).map((m) => `${fmtTime(m.at)} ${m.title}${m.detail ? ` - ${m.detail}` : ""}`));
  add("h2", t.note.transcript);
  note.transcript.forEach((l) => add("p", `[${fmtTime(l.start)}] ${speakerName(note, resolveSpeaker(note, l.speaker, s), s, t)}: ${l.text}`));
  if (note.attribution) add("p", note.attribution);
  return blocks;
}

export const fileName = (title: string) => title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "note";

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Друкуємо лише окремий блок (стилі в globals.css); у вікні друку людина обирає «Зберегти як PDF».
export function printPdf(blocks: Block[], title: string) {
  document.getElementById("print")?.remove();
  const root = Object.assign(document.createElement("div"), { id: "print" });
  for (const b of blocks) root.append(Object.assign(document.createElement(b.kind === "li" ? "p" : b.kind), { className: b.kind === "li" ? "li" : "", textContent: b.text }));
  document.body.append(root);
  // Назва вкладки стає назвою файлу.
  const previous = document.title;
  document.title = fileName(title);
  const restore = () => {
    document.title = previous;
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);
  window.print();
}

// ZIP без стиснення: цього досить, щоб Word відкрив документ.
function zip(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = (data: Uint8Array) => {
    let c = 0xffffffff;
    for (const byte of data) c = table[(c ^ byte) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const encoder = new TextEncoder();
  const record = (fields: [number, 2 | 4][], tail: Uint8Array) => {
    const size = fields.reduce((sum, f) => sum + f[1], 0);
    const out = new Uint8Array(size + tail.length);
    const view = new DataView(out.buffer);
    let at = 0;
    for (const [value, bytes] of fields) {
      if (bytes === 2) view.setUint16(at, value, true);
      else view.setUint32(at, value, true);
      at += bytes;
    }
    out.set(tail, size);
    return out;
  };
  const body: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const [path, content] of files) {
    const name = encoder.encode(path);
    const data = encoder.encode(content);
    const sum = crc(data);
    // версія, прапорець UTF-8, без стиснення, час і дата 01.01.2026
    const common: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5c21, 2], [sum, 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]];
    const local = record([[0x04034b50, 4], ...common], name);
    directory.push(record([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]], name));
    body.push(local, data);
    offset += local.length + data.length;
  }
  const dirSize = directory.reduce((sum, d) => sum + d.length, 0);
  const end = record([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [dirSize, 4], [offset, 4], [0, 2]], new Uint8Array());
  const parts = [...body, ...directory, end];
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  parts.reduce((at, p) => (out.set(p, at), at + p.length), 0);
  return out;
}

const xml = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function docx(blocks: Block[]): Blob {
  const paragraph = ({ kind, text }: Block) => {
    const size = kind === "h1" ? 32 : kind === "h2" ? 26 : 22;
    const spacing = kind === "h2" ? '<w:spacing w:before="240" w:after="80"/>' : '<w:spacing w:after="80"/>';
    const indent = kind === "li" ? '<w:ind w:left="360" w:hanging="240"/>' : "";
    const bold = kind === "h1" || kind === "h2" ? "<w:b/>" : "";
    return `<w:p><w:pPr>${spacing}${indent}</w:pPr><w:r><w:rPr>${bold}<w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${kind === "li" ? "• " : ""}${xml(text)}</w:t></w:r></w:p>`;
  };
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const files: [string, string][] = [
    ["[Content_Types].xml", `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`],
    ["_rels/.rels", `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
    ["word/document.xml", `${head}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${blocks.map(paragraph).join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`],
  ];
  return new Blob([zip(files)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
