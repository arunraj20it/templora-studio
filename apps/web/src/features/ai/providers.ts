import { z } from "zod";
import { answer, modelNames, routes } from "./ollama";
import { geminiRequest } from "./gemini";
import type { TemplateProvider } from "@arunraj.today/templora-core/schema";
export const names = {
  ollama: "Ollama",
  openai: "OpenAI",
  gemini: "Google Gemini",
  anthropic: "Anthropic",
  custom: "OpenAI compatible",
};
export type Kind = keyof typeof names;
export const bases: Record<Kind, string> = {
  ollama: "http://localhost:11434",
  openai: "https://api.openai.com/v1",
  gemini: "https://generativelanguage.googleapis.com/v1beta",
  anthropic: "https://api.anthropic.com/v1",
  custom: "",
};
export const configSchema = z.strictObject({
  kind: z.enum(["ollama", "openai", "gemini", "anthropic", "custom"]),
  base: z.string().max(512),
  model: z.string().max(160),
  json: z.boolean(),
  timeoutMinutes: z.number().int().min(1).max(120).optional(),
  thinking: z.enum(["auto", "off", "default"]).optional(),
  outputTokens: z.number().int().min(256).max(16384).optional(),
  stream: z.boolean().optional(),
});
export type Config = z.infer<typeof configSchema>;
export const ollamaMinutes = (c: Config) => c.timeoutMinutes ?? 15;
export function initial(kind: Kind): Config {
  return { kind, base: bases[kind], model: "", json: kind !== "custom" };
}
export const keys = new Map<string, string>();
export function endpoint(c: Config) {
  const raw =
    c.kind === "custom" || c.kind === "ollama" ? c.base : bases[c.kind];
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw Error("Enter a valid provider base URL.");
  }
  if (
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    !["https:", "http:"].includes(u.protocol)
  )
    throw Error(
      "Use an HTTP(S) base URL without credentials, query or fragment.",
    );
  if (
    u.protocol === "http:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)
  )
    throw Error("Use HTTPS for remote providers.");
  return u.href.replace(/\/+$/, "");
}
export function identity(c: Config) {
  return c.kind + ":" + endpoint(c);
}
export interface Provider extends TemplateProvider {
  models(): Promise<string[]>;
  generate(prompt: string, format?: object, system?: string): Promise<string>;
}
const model = z.string().min(1).max(160);
const part = z.object({ text: z.string() });
const MAX = 1024 * 1024;
async function bounded(r: Response, ollama = false) {
  if (!r.body || Number(r.headers.get("content-length")) > MAX)
    throw Error("Empty or oversized provider response.");
  const reader = r.body.getReader(),
    decoder = new TextDecoder();
  let total = 0,
    body = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if ((total += value.length) > MAX) {
      await reader.cancel();
      throw Error("Provider response exceeds 1 MiB.");
    }
    body += decoder.decode(value, { stream: true });
  }
  body += decoder.decode();
  if (ollama) return answer(body);
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw Error("Provider did not return JSON. Check the API base URL.");
  }
}
function parse<T>(schema: z.ZodType<T>, raw: unknown) {
  const result = schema.safeParse(raw);
  if (!result.success)
    throw Error(
      "Unsupported provider response. Check model and API compatibility.",
    );
  return result.data;
}
export function connect(
  c: Config,
  key = "",
  signal?: AbortSignal,
  timeout = c.kind === "ollama" ? ollamaMinutes(c) * 60_000 : 90000,
  report?: (message: string) => void,
): Provider {
  const base = endpoint(c),
    kind = c.kind;
  const root = kind === "ollama" ? new URL(base).origin : base;
  const auth: Record<string, string> = {};
  if (!key && kind !== "ollama" && kind !== "custom")
    throw Error("Enter your API key for this session in AI settings.");
  if (kind === "anthropic")
    Object.assign(auth, {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    });
  else if (kind === "gemini") auth["x-goog-api-key"] = key;
  else if (key) auth.Authorization = "Bearer " + key;
  async function request(path: string, payload?: unknown) {
    const budget =
      payload || kind === "ollama" ? timeout : Math.min(timeout, 12000);
    const limit = AbortSignal.timeout(budget);
    const combined = signal ? AbortSignal.any([signal, limit]) : limit;
    try {
      const send = () =>
        fetch(root + path, {
          method: payload ? "POST" : "GET",
          headers: payload
            ? { ...auth, "Content-Type": "application/json" }
            : auth,
          body: payload ? JSON.stringify(payload) : undefined,
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer",
          signal: combined,
        });
      const response =
        kind === "gemini"
          ? await geminiRequest(send, combined, budget, report)
          : await send();
      if (!response.ok)
        throw Error(
          [401, 403].includes(response.status)
            ? "Authentication failed. Check the key and permissions."
            : response.status === 404
              ? "Endpoint or model unavailable. Verify the address and installed models."
              : response.status === 429
                ? "Rate or quota limit reached. Retry later."
                : "Provider rejected the request (HTTP " +
                  response.status +
                  "). Check the model and request format.",
        );
      const result = await bounded(response, kind === "ollama" && !!payload);
      if (key && JSON.stringify(result).includes(key))
        throw Error("Discarded a response containing credentials.");
      return result;
    } catch (e) {
      if (signal?.aborted) throw Error("Request cancelled.");
      if (limit.aborted)
        throw Error(
          kind === "ollama"
            ? "Ollama timed out. Increase the request timeout in AI providers or try a smaller model."
            : "Provider timed out. Try a smaller request.",
        );
      if (e instanceof TypeError || e instanceof DOMException)
        throw Error(
          "Cannot reach provider. Check server, network and allowed browser origins.",
        );
      throw e;
    }
  }
  return {
    async models() {
      if (kind === "ollama")
        return modelNames(await request(routes(base).models));
      const raw = await request("/models");
      if (kind === "gemini") {
        return parse(
          z.object({
            models: z.array(
              z.object({
                name: model,
                supportedGenerationMethods: z.array(z.string()).optional(),
              }),
            ),
          }),
          raw,
        )
          .models.filter(
            (m) =>
              !m.supportedGenerationMethods ||
              m.supportedGenerationMethods.includes("generateContent"),
          )
          .map((m) => m.name.replace(/^models\//, ""));
      }
      return parse(
        z.object({ data: z.array(z.object({ id: model })) }),
        raw,
      ).data.map((m) => m.id);
    },
    async generate(prompt: string, format?: object, system?: string) {
      const m = c.model.trim();
      if (!m || /[\r\n]/.test(m) || m.length > 160)
        throw Error("Select or enter a model.");
      if (system && kind !== "gemini") prompt = system + "\n\n" + prompt;
      const messages = [{ role: "user", content: prompt }];
      if (kind === "ollama") {
        const { mode, chat } = routes(base);
        const stream = c.stream ?? false;
        const tokens = c.outputTokens ?? 4096;
        const r = await request(
          chat,
          mode === "compatible"
            ? {
                model: m,
                messages,
                stream,
                max_tokens: tokens,
                temperature: 0.2,
                response_format: c.json ? { type: "json_object" } : undefined,
              }
            : {
                model: m,
                ...(mode === "generate" ? { prompt } : { messages }),
                stream,
                think: c.thinking === "off" ? false : undefined,
                format: c.json ? (format ?? "json") : undefined,
                options: { temperature: 0.2, num_predict: tokens },
              },
        );
        if (typeof r !== "string") throw Error("Ollama returned no answer.");
        return r;
      }
      if (kind === "gemini") {
        const r = await request(
          "/models/" + encodeURIComponent(m) + ":generateContent",
          {
            systemInstruction: system
              ? { parts: [{ text: system }] }
              : undefined,
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: c.json
              ? { responseMimeType: "application/json" }
              : undefined,
          },
        );
        return parse(
          z.object({
            candidates: z
              .array(
                z.object({
                  content: z.object({ parts: z.array(part).min(1) }),
                }),
              )
              .min(1),
          }),
          r,
        )
          .candidates[0]!.content.parts.map((p) => p.text)
          .join("");
      }
      if (kind === "anthropic") {
        const r = await request("/messages", {
          model: m,
          messages,
          max_tokens: 6000,
        });
        return parse(
          z.object({
            content: z.array(z.object({ text: z.string().optional() })).min(1),
          }),
          r,
        )
          .content.map((p) => p.text)
          .join("");
      }
      const r = await request("/chat/completions", {
        model: m,
        messages,
        response_format: c.json ? { type: "json_object" } : undefined,
      });
      return parse(
        z.object({
          choices: z
            .array(
              z.object({ message: z.object({ content: z.string().min(1) }) }),
            )
            .min(1),
        }),
        r,
      ).choices[0]!.message.content;
    },
  };
}
