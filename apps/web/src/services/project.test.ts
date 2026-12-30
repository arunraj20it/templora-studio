import { expect, it } from "vitest";
import { parseProject, project, serialize } from "./project";
import { builtins, presets } from "../lib/catalog";
import { templates } from "@arunraj.today/templora-templates";
it("preserves design, variables and a custom theme without local links", async () => {
  const doc = builtins[0]!,
    theme = { ...presets[0]!, name: "New theme" };
  const file = await project(
    {
      doc,
      id: "demo",
      updated: 0,
      revision: 1,
      created: 0,
      used: 0,
      links: { abc: "secret-link" },
    },
    theme,
  );
  expect(serialize(file)).not.toContain("secret-link");
  expect(parseProject(file)).toMatchObject({ doc, theme });
  expect(parseProject({ ...file, template: templates[0] }).doc).toEqual(doc);
  expect(() => parseProject({ ...file, version: 9 })).toThrow(/version/);
  expect(() => parseProject({ ...file, theme: presets[1] })).toThrow(/theme/);
  expect(() =>
    parseProject({
      ...file,
      images: [
        { name: "a", type: "image/png", bytes: "abc", block: "missing" },
      ],
    }),
  ).toThrow(/image/);
});
