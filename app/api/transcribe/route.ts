// Приймає аудіо (малий файл напряму або шлях у приватному Blob) і запускає розшифровку.
import { del, get } from "@vercel/blob";
import { guard } from "@/config";
import { startTranscript, uploadAudio } from "@/lib/server/aai";
import { readTerms } from "@/lib/server/input";
import { check, fail, serviceFail, text } from "@/lib/server/guard";
import { canTranscribe } from "@/lib/server/usage";

export const maxDuration = 300;

export async function POST(request: Request) {
  const blocked = check(request, "transcribe");
  if (blocked) return blocked;
  try {
    let url: string;
    let language: string;
    let context: string;
    let maxSec: number;
    let terms: string[];
    if (request.headers.get("content-type")?.startsWith("application/json")) {
      const body = await request.json();
      const pathname = text(body.pathname, 300);
      if (!pathname.startsWith("uploads/")) return fail("bad_request", 400);
      language = text(body.language, 8);
      context = text(body.context, 2000);
      maxSec = Number(body.maxSec) || 0;
      terms = readTerms(body.terms);
      try {
        if (!(await canTranscribe())) throw new Error("busy");
        const file = await get(pathname, { access: "private", useCache: false });
        if (!file?.stream) return fail("bad_request", 400);
        url = await uploadAudio(file.stream);
      } finally {
        // Аудіо в нашому сховищі не лишаємо.
        await del(pathname).catch(() => console.error("blob delete failed"));
      }
    } else {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof Blob) || file.size === 0) return fail("bad_request", 400);
      if (file.size > guard.maxDirectBytes + 200_000) return fail("too_big", 413);
      language = text(form.get("language"), 8);
      context = text(form.get("context"), 2000);
      maxSec = Number(form.get("maxSec")) || 0;
      terms = readTerms(form.get("terms"));
      if (!(await canTranscribe())) return fail("busy", 503);
      url = await uploadAudio(await file.arrayBuffer());
    }
    return Response.json({ id: await startTranscript(url, language, context, maxSec, terms) });
  } catch (e) {
    console.error("transcribe failed", e instanceof Error ? e.name : "error");
    return serviceFail(e);
  }
}
