// Gemini generateContent із запасними моделями (3.8-flash уже віддавав 503).
import { models } from "@/config";
import { takeModelRequest } from "./usage";

type Attempt = { model: string; timeoutSec: number; thinking?: string };
type Options = { schema?: object; temperature?: number; chain?: Attempt[] };

// Моделі, чия добова квота вичерпана: до кінця доби не питаємо. Квота Gemini оновлюється опівночі за тихоокеанським часом.
const exhausted = new Map<string, string>();
const quotaDay = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

export async function generate(prompt: string, { schema, temperature = 0.2, chain = models.notes }: Options = {}): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("config");
  const config = { temperature, ...(schema ? { responseMimeType: "application/json", responseSchema: schema } : {}) };
  // Квота, оплата чи перевантаження сервісу - це «спробуй пізніше», а не збій.
  let overloaded = false;
  for (const { model, timeoutSec, thinking } of chain) {
    const body = JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { ...config, ...(thinking ? { thinkingConfig: { thinkingLevel: thinking } } : {}) },
    });
    if (exhausted.get(model) === quotaDay()) {
      overloaded = true;
      continue;
    }
    if (!(await takeModelRequest())) throw new Error("busy");
    const started = Date.now();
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
        // 429 із «PerDay» - добова квота; звичайний 429 - забагато запитів за хвилину.
        const daily = res.status === 429 && (await res.text().catch(() => "")).includes("PerDay");
        if (daily) exhausted.set(model, quotaDay());
        console.error("gemini", model, res.status, daily ? "daily quota" : "", `${Date.now() - started}ms`);
        overloaded ||= res.status === 402 || res.status === 429 || res.status >= 500;
        if (res.status === 429 && !daily) await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      const data = await res.json();
      const text: string = (data.candidates?.[0]?.content?.parts ?? [])
        .filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (!text.trim()) continue;
      if (schema) JSON.parse(text);
      console.log("gemini ok", model, `${Date.now() - started}ms`);
      return text;
    } catch (e) {
      console.error("gemini", model, e instanceof Error ? e.name : "error");
      overloaded ||= e instanceof Error && e.name === "TimeoutError";
    }
  }
  throw new Error(overloaded ? "busy" : "server");
}
