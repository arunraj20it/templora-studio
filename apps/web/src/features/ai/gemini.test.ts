import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { connect, initial } from "./providers";

const config = { ...initial("gemini"), model: "fixture" };
const busy = (retryAfter = "") =>
  new Response("private response", {
    status: 503,
    headers: { "Retry-After": retryAfter },
  });
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("respects Retry-After, keeps the original payload and recovers", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce(busy("4"))
    .mockResolvedValueOnce(
      Response.json({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }),
    );
  vi.stubGlobal("fetch", send);
  const reply = connect(config, "fixture-key").generate("hello");
  await vi.advanceTimersByTimeAsync(3999);
  expect(send).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(await reply).toBe("ok");
  expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
});
it("reports sustained outages after two retries without exposing the response", async () => {
  const send = vi.fn(async () => busy());
  vi.stubGlobal("fetch", send);
  const result = expect(
    connect(config, "fixture-key").models(),
  ).rejects.toThrow(
    /^Gemini is temporarily unavailable \(HTTP 503\)\. Try again later or select another available Gemini model\.$/,
  );
  await vi.runAllTimersAsync();
  await result;
  expect(send).toHaveBeenCalledTimes(3);
});
it("cancels a pending retry", async () => {
  const send = vi.fn(async () => busy());
  vi.stubGlobal("fetch", send);
  const controller = new AbortController();
  const reply = connect(config, "fixture-key", controller.signal).generate(
    "hello",
  );
  await vi.advanceTimersByTimeAsync(100);
  controller.abort();
  await expect(reply).rejects.toThrow("cancelled");
  await vi.runAllTimersAsync();
  expect(send).toHaveBeenCalledTimes(1);
});
it("does not retry beyond the discovery deadline", async () => {
  const send = vi.fn(async () =>
    busy(new Date(Date.now() + 60000).toUTCString()),
  );
  vi.stubGlobal("fetch", send);
  await expect(connect(config, "fixture-key").models()).rejects.toThrow("503");
  expect(send).toHaveBeenCalledTimes(1);
});
it.each([400, 401, 403, 404, 429])("does not retry HTTP %i", async (status) => {
  const send = vi.fn(async () => new Response(null, { status }));
  vi.stubGlobal("fetch", send);
  await expect(
    connect(config, "fixture-key").generate("hello"),
  ).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(1);
});
