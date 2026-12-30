import { it, expect } from "vitest";
import { builtins } from "../lib/catalog";
import { example } from "./examples";
it("generates examples using actual files and escapes subjects", () => {
  const d = builtins[0]!;
  expect(example(d, "node", "subject")).toContain(d.id + ".templora.json");
  expect(example(d, "python", '"subject"')).toContain(
    JSON.stringify('"subject"'),
  );
});
