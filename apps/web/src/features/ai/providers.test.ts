import { it, expect, vi, afterEach } from "vitest";
import { initial, connect, type Kind, endpoint } from "./providers";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("allows long Ollama requests for discovery and chat without raising hosted limits", async () => {
  const spy = vi.spyOn(AbortSignal, "timeout");
  for (const timeoutMinutes of [undefined, 45, 120]) {
    const local = connect({
      ...initial("ollama"),
      model: "local",
      timeoutMinutes,
    });
    mock({ models: [{ name: "local" }] });
    await local.models();
    expect(spy).toHaveBeenLastCalledWith((timeoutMinutes ?? 15) * 60000);
    mock({ message: { content: "{}" } });
    await local.generate("brief");
    expect(spy).toHaveBeenLastCalledWith((timeoutMinutes ?? 15) * 60000);
  }
  mock({ data: [] });
  await connect(initial("openai"), "test-key").models();
  expect(spy).toHaveBeenLastCalledWith(12000);
});
const mock = (obj: unknown, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(obj, { status })),
  );
const c = (kind: Kind) => ({
  ...initial(kind),
  model: "fixture",
  ...(kind === "custom" ? { base: "https://example.com/v1" } : {}),
});
it.each(["openai", "anthropic", "gemini"] as const)(
  "handles %s authentication failure without returning secrets",
  async (k) => {
    mock({ error: "private-credential" }, 401);
    await expect(connect(c(k), "private-credential").models()).rejects.toThrow(
      /Authentication failed/,
    );
  },
);
it.each(["http://localhost:11434", "https://models.example.org"])(
  "lists and chats via %s",
  async (base) => {
    const provider = connect({ ...c("ollama"), base });
    mock({ models: [{ name: "fixture" }] });
    expect(await provider.models()).toEqual(["fixture"]);
    mock({ message: { content: "{}" } });
    expect(await provider.generate("design")).toBe("{}");
    mock({}, 404);
    await expect(provider.generate("x")).rejects.toThrow(/unavailable/);
  },
);
it.each(["custom", "anthropic", "gemini", "openai"] as const)(
  "parses %s text",
  async (k) => {
    mock(
      k === "gemini"
        ? { candidates: [{ content: { parts: [{ text: "ok" }] } }] }
        : k === "anthropic"
          ? { content: [{ text: "ok" }] }
          : { choices: [{ message: { content: "ok" } }] },
    );
    expect(await connect(c(k), "test-token").generate("design")).toEqual("ok");
  },
);
it("handles invalid endpoints, malformed data, network failure and timeouts", async () => {
  for (const base of [
    "http://example.com",
    "https://user:secret@example.org",
    "file:///test",
    "https://example.org?q=x",
  ])
    expect(() => endpoint({ ...c("custom"), base })).toThrow();
  mock({});
  await expect(connect(c("custom")).generate("x")).rejects.toThrow(
    /Unsupported/,
  );
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("raw data")));
  await expect(connect(c("ollama")).models()).rejects.toThrow(/Cannot reach/);
  vi.stubGlobal(
    "fetch",
    (_: string, init: RequestInit) =>
      new Promise((_, reject) =>
        init.signal!.addEventListener("abort", () => reject(Error())),
      ),
  );
  await expect(
    connect(c("ollama"), "", undefined, 5).generate("x"),
  ).rejects.toThrow(/timed out/);
});
