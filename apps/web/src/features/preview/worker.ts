import { renderer, mrmlCompiler } from "@arunraj.today/templora-core/engine";
import init, { Engine } from "mrml/web/mrml_wasm.js";
import wasm from "mrml/web/mrml_wasm_bg.wasm?url";
const ready = init({ module_or_path: wasm }).then(() =>
  renderer(mrmlCompiler(new Engine())),
);
self.onmessage = async ({ data: { doc, theme, data, id } }) => {
  try {
    const render = await ready;
    self.postMessage({ id, result: await render(doc, theme, data) });
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) });
  }
};
