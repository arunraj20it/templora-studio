// Accept native Ollama and gateways that translate the API into OpenAI-compatible JSON.
type RecordValue = Record<string, unknown>;
function object(v: unknown): RecordValue {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as RecordValue)
    : {};
}
export function routes(endpoint: string) {
  const base = new URL(endpoint).pathname.replace(/\/+$/, "");
  if (/\/v1(?:\/chat\/completions|\/models)?$/i.test(base)) {
    const root = base.replace(/\/(chat\/completions|models)$/i, "");
    return {
      models: root + "/models",
      chat: root + "/chat/completions",
      mode: "compatible",
    } as const;
  }
  const generate = /\/api\/generate$/i.test(base);
  const root = base.replace(/\/api(?:\/(?:generate|tags|chat))?$/i, "");
  return {
    models: root + "/api/tags",
    chat: root + (generate ? "/api/generate" : "/api/chat"),
    mode: generate ? "generate" : "chat",
  } as const;
}
export function modelNames(raw: unknown) {
  const envelope = object(raw);
  if (envelope.error)
    throw Error(
      "Ollama rejected model discovery. Check the server and access permissions.",
    );
  const list = [
    raw,
    envelope.models,
    envelope.data,
    object(envelope.data).models,
  ].find(Array.isArray);
  if (!list)
    throw Error(
      "Missing model list. Check the Ollama server URL or enter a model name manually.",
    );
  const names = new Set<string>();
  for (const entry of list) {
    const item = object(entry);
    const id = [entry, item.name, item.model, item.id].find(
      (v): v is string =>
        typeof v === "string" &&
        !!v.trim() &&
        v.length <= 160 &&
        !/[\r\n]/.test(v),
    );
    if (id) names.add(id.trim());
  }
  if (list.length && !names.size)
    throw Error(
      "The model list has no valid model names. Enter a model ID manually.",
    );
  return [...names];
}
function content(v: unknown): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v))
    return v
      .map((item) => {
        const part = object(item);
        return typeof item === "string"
          ? item
          : (!part.type ||
                part.type === "text" ||
                part.type === "output_text") &&
              typeof part.text === "string"
            ? part.text
            : "";
      })
      .join("");
  const value = object(v);
  if (
    value.blocks ||
    value.updates ||
    value.append ||
    value.colors ||
    value.template
  )
    return JSON.stringify(value);
  return "";
}
function frames(body: string): unknown[] {
  const text = body.trim();
  if (!text)
    throw Error(
      "Ollama returned an empty response. Check the model and retry.",
    );
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value : [value];
  } catch {
    const rows = text
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !/^(?:event:|id:|retry:|:)/.test(s));
    try {
      return rows.map((row) => {
        const data = row.replace(/^data:\s*/, "");
        return data === "[DONE]"
          ? { done: true }
          : (JSON.parse(data) as unknown);
      });
    } catch {
      throw Error(
        "Invalid Ollama JSON or incomplete stream. Check the API URL and server timeout.",
      );
    }
  }
}
export function answer(body: string) {
  const parts = frames(body);
  let output = "",
    ended = false,
    streaming = parts.length > 1,
    reasoning = false;
  for (const part of parts) {
    const outer = object(part);
    if (outer.error)
      throw Error(
        "Ollama reported a generation error. Check the model and server logs.",
      );
    const frame =
      outer.data && !Array.isArray(outer.data) && typeof outer.data === "object"
        ? object(outer.data)
        : outer;
    if (frame.error)
      throw Error(
        "Ollama reported a generation error. Check the model and server logs.",
      );
    const choice = object(
      Array.isArray(frame.choices) ? frame.choices[0] : null,
    );
    const msg = object(frame.message ?? choice.message ?? choice.delta);
    const reason = frame.done_reason ?? choice.finish_reason;
    if (reason === "length" || reason === "max_tokens")
      throw Error(
        "Ollama reached the output token limit. Increase the token budget or request a shorter email.",
      );
    if (frame.done === false || choice.delta) streaming = true;
    if (frame.done === true || reason) ended = true;
    reasoning ||= !!(msg.thinking || msg.reasoning_content || frame.thinking);
    if (typeof part === "string") {
      output += part;
      continue;
    }
    output +=
      content(msg.content) ||
      content(frame.response) ||
      content(choice.text) ||
      content(frame.content) ||
      content(frame.output_text) ||
      content(frame.text) ||
      content(frame);
  }
  if (streaming && !ended)
    throw Error(
      "Ollama stopped before completing the stream. Check the connection and retry.",
    );
  // Some gateways combine a private reasoning section with the final answer.
  const final = output
    .replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, "")
    .trim();
  if (/<\/?think(?:ing)?>/i.test(final) || (!final && reasoning))
    throw Error(
      "Ollama returned reasoning without a complete answer. Disable thinking or increase the output budget.",
    );
  if (!final)
    throw Error(
      "No final content from Ollama. Check the model, token limit and API route.",
    );
  return final;
}
