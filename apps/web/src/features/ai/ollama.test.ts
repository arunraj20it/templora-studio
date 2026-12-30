import { expect, it, vi, afterEach } from "vitest";
import { answer, routes, modelNames } from "./ollama";
import { connect, initial } from "./providers";
import { decode, ask, generated } from "./generation";
import { presets } from "../../lib/catalog";
import { expandOutline } from "./structured";
it("assembles a validated editor document from a constrained native response", async () => {
  const outline = {
    name: "Sample",
    subject: "Welcome",
    heading: "Welcome {{name}}",
    blocks: [
      { type: "card", text: "1. Start\n2. Review" },
      {
        type: "columns",
        left: [{ type: "text", text: "Details" }],
        right: [{ type: "button", text: "Go", url: "https://example.com" }],
      },
    ],
    variables: [{ key: "name", example: "Sam" }],
  };
  const fetcher = vi.fn<(url: string, opts: RequestInit) => Promise<Response>>(
    async () =>
      Response.json({ message: { content: JSON.stringify(outline) } }),
  );
  vi.stubGlobal("fetch", fetcher);
  const config = { ...initial("ollama"), model: "fixture:small" };
  const result = await ask(config, "welcome", new AbortController().signal);
  const doc = generated(result, presets[1]!, "business");
  expect(doc.theme).toBe("grove");
  expect(doc.variables.name?.example).toBe("Sam");
  expect(doc.blocks[3]).toHaveProperty("columns");
  expect(JSON.parse(String(fetcher.mock.lastCall![1].body)).format.type).toBe(
    "object",
  );
  expect(() => expandOutline({ ...outline, variables: [] })).toThrow();
  for (const block of [
    { type: "html", text: "unsafe" },
    { type: "image", url: "javascript:bad", alt: "unsafe" },
  ]) {
    expect(() => expandOutline({ ...outline, blocks: [block] })).toThrow();
  }
});
afterEach(() => vi.unstubAllGlobals());
it("accepts different model lists and ignores incomplete rows", () => {
  for (const data of [
    { models: [null, { model: "fixture:small" }] },
    { data: [{ id: "fixture:small" }] },
    ["fixture:small"],
    { data: { models: [{ name: "fixture:small" }] } },
  ])
    expect(modelNames(data)).toEqual(["fixture:small"]);
  expect(() => modelNames({ error: "private" })).toThrow(/discovery/);
});
it("uses the selected API route without losing gateway prefixes", () => {
  for (const suffix of ["", "/api", "/api/", "/api/tags", "/api/chat"]) {
    expect(routes("https://example.org/prefix" + suffix)).toMatchObject({
      models: "/prefix/api/tags",
      chat: "/prefix/api/chat",
    });
  }
  expect(routes("https://example.org/api/generate").mode).toBe("generate");
  expect(routes("https://example.org/v1/chat/completions")).toMatchObject({
    models: "/v1/models",
    chat: "/v1/chat/completions",
  });
});
it("extracts only final content from native and proxy response variants", () => {
  const text = '{"ready":true}';
  for (const raw of [
    { message: { content: text, thinking: "private" } },
    { response: text },
    { choices: [{ message: { content: text } }] },
    { choices: [{ text }] },
    {
      data: {
        message: {
          content: [
            { type: "reasoning", text: "private" },
            { type: "text", text },
          ],
        },
      },
    },
    { message: { content: "<think>private</think>" + text } },
    { output_text: text },
    { content: text },
  ])
    expect(decode(answer(JSON.stringify(raw)))).toEqual({ ready: true });
  expect(
    answer(JSON.stringify({ message: { content: { updates: [] } } })),
  ).toBe('{"updates":[]}');
});
it("combines streamed final fragments and refuses unfinished, empty or truncated output", () => {
  expect(
    answer(
      '{"message":{"thinking":"private"},"done":false}\n{"message":{"content":"{"},"done":false}\n{"message":{"content":"}"},"done":true}',
    ),
  ).toBe("{}");
  expect(
    answer(
      'data: {"choices":[{"delta":{"content":"{"}}]}\n\ndata: {"choices":[{"delta":{"content":"}"}}]}\n\ndata: [DONE]',
    ),
  ).toBe("{}");
  expect(() => answer('{"done":false,"response":"{}"}')).toThrow(/stream/);
  expect(() =>
    answer(
      '{"done_reason":"length","message":{"thinking":"private","content":""}}',
    ),
  ).toThrow(/token limit/);
  expect(() =>
    answer('{"message":{"thinking":"private","content":""}}'),
  ).toThrow(/reasoning/);
  expect(() => answer('{"message":{"content":""}}')).toThrow(/No final/);
  expect(() => answer('{"error":"private"}')).toThrow(/generation error/);
  expect(() => answer("<html>gateway</html>")).toThrow(/Invalid Ollama/);
});
it("handles Unicode fragments split across network reads", async () => {
  const bytes = new TextEncoder().encode(
    '{"message":{"content":"🌍"},"done":true}',
  );
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
            controller.close();
          },
        }),
      ),
  );
  expect(
    await connect({
      ...initial("ollama"),
      model: "fixture:small",
      stream: true,
    }).generate("hi"),
  ).toBe("🌍");
});
it("uses matching request shapes for explicit generate and v1 URLs", async () => {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string, opts: RequestInit) => {
    calls.push(url);
    const body = JSON.parse(String(opts.body));
    if (url.endsWith("generate")) {
      expect(body.prompt).toBe("sample");
      expect(body.messages).toBeUndefined();
      return Response.json({ response: "{}" });
    }
    expect(body.messages[0].content).toBe("sample");
    expect(body.response_format.type).toBe("json_object");
    expect(body.options).toBeUndefined();
    return Response.json({ choices: [{ message: { content: "{}" } }] });
  });
  for (const path of ["/api/generate", "/v1/models"]) {
    const provider = connect({
      ...initial("ollama"),
      model: "demo",
      base: "https://example.org/proxy" + path,
    });
    expect(await provider.generate("sample")).toBe("{}");
  }
  expect(calls).toEqual([
    "https://example.org/proxy/api/generate",
    "https://example.org/proxy/v1/chat/completions",
  ]);
});
it("uses the selected model and only disables thinking when requested", async () => {
  const fetcher = vi.fn<(url: string, opts: RequestInit) => Promise<Response>>(
    async () => Response.json({ message: { content: "{}" } }),
  );
  vi.stubGlobal("fetch", fetcher);
  for (const model of ["fixture:small", "repo/fixture:large", "other"]) {
    const c = { ...initial("ollama"), model, outputTokens: 8192 };
    await connect(c).generate("demo");
    const payload = JSON.parse(String(fetcher.mock.lastCall![1].body));
    expect(payload.model).toBe(model);
    expect(payload.think).toBeUndefined();
    expect(payload.options.num_predict).toBe(8192);
    await connect({ ...c, thinking: "off" }).generate("demo");
    expect(JSON.parse(String(fetcher.mock.lastCall![1].body)).think).toBe(
      false,
    );
  }
});
