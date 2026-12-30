import { fileURLToPath } from "node:url";
import { Templora } from "@arunraj.today/templora-core";
const studio = new Templora({
  templatesDir: fileURLToPath(new URL(".", import.meta.url)),
});
console.log((await studio.render("invitation", { name: "Arun" })).text);
