import { renderer } from "@templora/core/engine";
import mjml from "mjml-browser";
const render = renderer(mjml);
self.onmessage = async ({ data: { doc, theme, data, id } }) => {
  try {
    self.postMessage({ id, result: await render(doc, theme, data) });
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) });
  }
};
