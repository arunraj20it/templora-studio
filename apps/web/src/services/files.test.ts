import { it, expect } from "vitest";
import { legacy, readJson } from "./files";
import { builtins, presets } from "../lib/catalog";
import { templates } from "@arunraj.today/templora-templates";
const file = (v: unknown) =>
  new File([JSON.stringify(v)], "design.json", { type: "application/json" });
it("round trips compatible templates through v1 and v2", async () => {
  for (const [i, t] of builtins.entries()) {
    expect(legacy(t)).toEqual(templates[i]);
    expect(await readJson(file(t))).toEqual(t);
  }
});
it("rejects unknown properties, oversized input, and unsupported versions", async () => {
  await expect(
    readJson(file({ ...builtins[0], extra: true })),
  ).rejects.toThrow();
  await expect(readJson(file({ version: 42 }))).rejects.toThrow(/Unsupported/);
  await expect(readJson(file("A".repeat(262145)))).rejects.toThrow(/256/);
  await expect(readJson(new File(["{}"], "file.js"))).rejects.toThrow(/JSON/);
});
it("round trips themes", async () => {
  expect(await readJson(file(presets[0]), true)).toEqual(presets[0]);
});
