import { validatedRenderer, type Compiler } from "./compile.js";
import { upgradeTemplate, upgradeTheme } from "./design.js";
import type { Data } from "./schema.js";
export function renderer(mjml: Compiler) {
  const compile = validatedRenderer(mjml);
  return async function renderTemplate(
    template: unknown,
    theme: unknown,
    data: Data = {},
  ) {
    return compile(upgradeTemplate(template), upgradeTheme(theme), data);
  };
}
