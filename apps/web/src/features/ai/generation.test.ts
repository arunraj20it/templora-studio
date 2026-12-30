import { it, expect } from "vitest";
import { builtins, presets } from "../../lib/catalog";
import { generated, decode } from "./generation";
it.each([
  "otp-verification",
  "welcome",
  "password-reset",
  "order-confirmation",
  "meeting-invitation",
])("validates a structured %s response as a fresh design", (id) => {
  const t = builtins.find((b) => b.id === id)!;
  const d = generated(decode(JSON.stringify(t)), presets[1]!, t.category);
  expect(d.id).not.toBe(id);
  expect(d.theme).toBe("grove");
  expect(d.blocks).toEqual(t.blocks);
});
it("rejects unsafe model output", () => {
  expect(() => decode("bad")).toThrow();
  for (const type of ["html", "script", "unknown"])
    expect(() =>
      generated(
        {
          ...builtins[0],
          blocks: [{ id: "x", content: { type, text: "hello" } }],
        },
        presets[0]!,
        "business",
      ),
    ).toThrow();
});
import { propose } from "./generation";
it("preserves structure and restricts scope", () => {
  const d = builtins[0]!,
    p = presets[0]!,
    id = d.blocks[1]!.id,
    patch = { updates: [{ id, text: "Changed" }] };
  expect(() => propose(patch, d, p, d.blocks[0]!.id)).toThrow();
  const result = propose(patch, d, p, id);
  expect(result.design.blocks[1]).toMatchObject({
    content: { text: "Changed" },
  });
  expect(result.design.blocks).toHaveLength(d.blocks.length);
  expect(d.blocks[1]).not.toEqual(result.design.blocks[1]);
  expect(() => propose({ remove: [id] }, d, p, "")).toThrow();
});
import { example, guide, editGuide } from "./prompts";
import { designSchema } from "@arunraj.today/templora-core/design";
import { ask } from "./generation";
import { keys, identity, initial } from "./providers";
import { vi } from "vitest";

it("recovers invalid AI backgrounds on blocks 0 and 9 without weakening imports", () => {
  const blocks = Array.from({ length: 10 }, (_, i) => ({
    id: "item-" + i,
    content: { type: "text", text: "Hello" },
    style: {
      background:
        i === 0
          ? "transparent"
          : i === 9
            ? "linear-gradient(red, blue)"
            : "#FFF",
      color: " 123456 ",
      padding: 14,
    },
  }));
  const raw = { ...example, blocks };
  const result = generated(raw, presets[0]!, "business");
  for (const i of [0, 9])
    expect(result.blocks[i]?.style).toEqual({ color: "#123456", padding: 14 });
  expect(result.blocks[1]?.style?.background).toBe("#FFFFFF");
  expect(designSchema.safeParse(raw).success).toBe(false);
  expect(() =>
    generated(
      { ...raw, blocks: [{ ...blocks[0], style: { padding: 400 } }] },
      presets[0]!,
      "business",
    ),
  ).toThrow();
});

it("handles nested styles and patch overrides without changing the source", () => {
  const doc = designSchema.parse(example);
  const row = {
    id: "extra",
    columns: [
      [
        {
          id: "more",
          content: { type: "divider" },
          style: { background: null, borderColor: "#abc" },
        },
      ],
    ],
  };
  const result = propose(
    {
      updates: [
        {
          id: "intro",
          style: { background: "transparent", color: "#123456ff" },
        },
      ],
      append: [row],
    },
    doc,
    presets[0]!,
    "",
  );
  expect(result.design.blocks[1]?.style).toMatchObject({
    background: "#F0F8FF",
    color: "#123456",
  });
  expect(result.design.blocks.at(-1)).toMatchObject({
    columns: [[{ style: { borderColor: "#aabbcc" } }]],
  });
  expect(doc.blocks[1]?.style?.color).toBe("#173544");
});

it.each(["design", "edit"] as const)(
  "sends Gemini the %s system contract alongside the brief",
  async (mode) => {
    const config = { ...initial("gemini"), model: "fixture" };
    const prompt = JSON.stringify({
      prompt: "Design a launch email",
      theme: "harbor",
    });
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    keys.set(identity(config), "mock-key");
    try {
      await ask(config, prompt, new AbortController().signal, mode);
      const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
      const system = body.systemInstruction.parts[0].text;
      expect(system).toBe(mode === "design" ? guide : editGuide);
      expect(system).toContain("^#[a-fA-F0-9]{6}$");
      expect(body.contents).toEqual([
        { role: "user", parts: [{ text: prompt }] },
      ]);
      expect(body.generationConfig.responseMimeType).toBe("application/json");
      if (mode === "design") expect(system).toContain(JSON.stringify(example));
    } finally {
      keys.delete(identity(config));
      vi.unstubAllGlobals();
    }
  },
);
import { problem } from "./generation";
import otpEmail from "../../../../../examples/custom-template/otp-checklist.json";

it("recovers an OTP email with a short checklist and one CTA in red and yellow", () => {
  const sample = designSchema.parse(otpEmail);
  const blocks = sample.blocks.map((block, index) => {
    if (index === 2)
      return { ...block, content: { type: "otp", code: "{{otp}}" } };
    if (index === 4)
      return {
        ...block,
        content: {
          type: "checklist",
          items: [
            "Confirm you requested this code.",
            { text: "Enter it only on the sign-in page." },
            "• Never share it with anyone.",
          ],
        },
      };
    if (index === 5)
      return {
        ...block,
        content: {
          type: "cta",
          label: "Continue to sign in",
          href: "{{verificationUrl}}",
        },
      };
    return block;
  });
  const result = generated(
    { ...sample, blocks },
    presets[0]!,
    "authentication",
  );
  expect(result.blocks).toEqual(sample.blocks);
  expect(guide).toContain("checklists");
});

it.each([
  [{ type: "button", text: "Verify" }, "blocks.4.content.url"],
  [
    { type: "button", text: "Verify", url: "javascript:bad" },
    "blocks.4.content.url",
  ],
  [
    { type: "list", items: [{ url: "https://example.com" }] },
    "blocks.4.content.type",
  ],
  [{ type: "otp" }, "blocks.4.content.text"],
])("explains invalid fifth block %o", (content, path) => {
  const blocks = otpEmail.blocks.map((b, i) =>
    i === 4 ? { ...b, content } : b,
  );
  const parsed = designSchema.safeParse({ ...otpEmail, blocks });
  expect(problem(parsed.error)).toContain(path);
});
import { alignmentPatch } from "./alignment";
it("targets nested blocks for multi-part alignment and keeps mixed requests with AI", () => {
  const doc = designSchema.parse(example);
  const nodes = doc.blocks.flatMap((b) =>
    "columns" in b ? [b, ...b.columns.flat()] : [b],
  );
  expect(
    alignmentPatch("Align the heading to the left and center the button", nodes)
      ?.updates,
  ).toEqual([
    { id: "intro", style: { align: "left" } },
    { id: "open", style: { align: "center" } },
  ]);
  expect(
    alignmentPatch("Align the heading left and change its color", nodes),
  ).toBeUndefined();
  expect(
    alignmentPatch("Align buttons right", nodes, doc.blocks[1])?.updates,
  ).toEqual([]);
});
