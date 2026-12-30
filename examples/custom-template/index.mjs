import { fileURLToPath } from "node:url";
import { Templora } from "@templora/core";
const studio = new Templora({
  templatesDir: fileURLToPath(new URL(".", import.meta.url)),
});
console.log((await studio.render("invitation", { name: "Arun" })).text);
