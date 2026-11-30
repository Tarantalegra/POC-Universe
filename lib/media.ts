import { uploadTypes } from "@/config";

// Тип аудіо чи відео для вибраного файлу; null - такий формат не підтримується.
export function mediaType(file: File): string | null {
  if (/^(audio|video)\//.test(file.type)) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return Object.hasOwn(uploadTypes, extension) ? uploadTypes[extension] : null;
}

// Тривалість файлу за метаданими; null, якщо браузер не може її прочитати.
export function mediaDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const media = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (value: number | null) => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done(null), 20_000);
    media.preload = "metadata";
    media.onloadedmetadata = () => done(Number.isFinite(media.duration) ? media.duration : null);
    media.onerror = () => done(null);
    media.src = url;
  });
}
