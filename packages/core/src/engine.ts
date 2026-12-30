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

// Both runtimes compile the same validated MJML with external includes disabled.
export function mrmlCompiler(engine: import("mrml").Engine): Compiler {
  engine.setParserOptions({ includeLoader: { type: "noop" } });
  engine.setRenderOptions({
    disableComments: false,
    fonts: {},
    socialIconOrigin: null,
  });
  return async (markup) => {
    const result = engine.toHtml(markup);
    if (result.type === "error")
      throw new Error("MJML compilation failed: " + result.message);
    return { html: result.content, errors: [] };
  };
}
