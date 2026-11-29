// Gemini generateContent із запасними моделями (3.8-flash уже віддавав 503).
import { models } from "@/config";

type Options = { schema?: object; temperature?: number };

export async function generate(prompt: string, { schema, temperature = 0.2 }: Options = {}): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("config");
  const config = { temperature, ...(schema ? { responseMimeType: "application/json", responseSchema: schema } : {}) };
  for (const { model, timeoutSec, thinking } of models.notes as { model: string; timeoutSec: number; thinking?: string }[]) {
    const body = JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { ...config, ...(thinking ? { thinkingConfig: { thinkingLevel: thinking } } : {}) },
    });
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": key, "content-type": "application/json" },
        body,
        cache: "no-store",
        // Довга розшифровка читається довше: +1 с на кожні 2 тис. знаків, не більше +40 с.
        signal: AbortSignal.timeout((timeoutSec + Math.min(40, Math.round(prompt.length / 2000))) * 1000),
      });
      if (!res.ok) {
        console.error("gemini", model, res.status);
        if (res.status === 429) await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      const data = await res.json();
      const text: string = (data.candidates?.[0]?.content?.parts ?? [])
        .filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (!text.trim()) continue;
      if (schema) JSON.parse(text);
      console.log("gemini ok", model);
      return text;
    } catch (e) {
      console.error("gemini", model, e instanceof Error ? e.name : "error");
    }
  }
  throw new Error("server");
}
