import { it, expect } from "vitest";
import { Templora } from "@arunraj.today/templora-core";
import { themes } from "@arunraj.today/templora-themes";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
it("imports JSON from disk, honors edits and rejects mismatched or oversized files", async () => {
  const dir = await mkdtemp(join(tmpdir(), "templora-test-"));
  const studio = new Templora({
    templatesDir: "examples/custom-template",
    themesDir: dir,
  });
  const path = join(dir, "ink.json");
  for (const companyName of ["Studio", "Updated"]) {
    await writeFile(
      path,
      JSON.stringify({ ...themes[2], brand: { companyName } }),
    );
    expect(
      (await studio.render("invitation", { name: "Arun" })).text,
    ).toContain(companyName);
  }
  await writeFile(path, JSON.stringify(themes[0]));
  await expect(studio.theme("ink")).rejects.toThrow(/mismatch/);
  await writeFile(path, " ".repeat(262145));
  await expect(studio.theme("ink")).rejects.toThrow(/256 KiB/);
});
it("keeps cached themes independent of consumer changes", async () => {
  const studio = new Templora();
  const theme = await studio.theme("ink");
  theme.brand.companyName = "Changed";
  expect((await studio.theme("ink")).brand.companyName).toBe("Forma");
});
