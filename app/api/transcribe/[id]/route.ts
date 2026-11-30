// Стан розшифровки. Після того як браузер зберіг репліки, він викликає DELETE.
import { deleteTranscript, getTranscript } from "@/lib/server/aai";
import { fail, serviceFail } from "@/lib/server/guard";
import { countTranscript } from "@/lib/server/usage";
import { splitLine } from "@/lib/split";

type Context = { params: Promise<{ id: string }> };
const valid = (id: string) => /^[A-Za-z0-9-]{16,64}$/.test(id);

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!valid(id)) return fail("bad_request", 400);
  try {
    const t = await getTranscript(id);
    if (t.status === "error") {
      await deleteTranscript(id).catch(() => {});
      const reason = (t.error ?? "").toLowerCase();
      console.error("transcript error");
      if (/no spoken audio|too short|no speech/.test(reason)) return fail("no_speech", 422);
      if (/does not appear to contain audio|format|decode|corrupt|unsupported/.test(reason)) return fail("bad_format", 422);
      return fail("server", 502);
    }
    if (t.status !== "completed") return Response.json({ status: "processing" });
    const lines = (t.utterances ?? []).flatMap((u) =>
      splitLine({
        speaker: u.speaker,
        start: Math.round(u.start / 1000),
        end: Math.round(u.end / 1000),
        text: u.text,
        w: u.words?.map((word) => Math.round(word.start / 100) / 10),
      }),
    );
    if (!lines.length) {
      await deleteTranscript(id).catch(() => {});
      return fail("no_speech", 422);
    }
    const durationSec = Math.round(t.audio_duration ?? lines.at(-1)!.end);
    await countTranscript(id, durationSec);
    return Response.json({ status: "done", lines, durationSec, language: t.language_code ?? "en" });
  } catch (e) {
    return serviceFail(e);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!valid(id)) return fail("bad_request", 400);
  try {
    await deleteTranscript(id);
    return Response.json({ ok: true });
  } catch {
    return fail("server", 502);
  }
}
