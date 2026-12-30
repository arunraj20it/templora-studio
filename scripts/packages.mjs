import { readFileSync } from "node:fs";
import { resolve } from "node:path";
export const packages = ["themes", "templates", "core", "nodemailer"].map(
  (name) => {
    const manifest = JSON.parse(
      readFileSync("packages/" + name + "/package.json", "utf8"),
    );
    return {
      name: manifest.name,
      version: manifest.version,
      file: resolve(
        "artifacts",
        "templora-" + name + "-" + manifest.version + ".tgz",
      ),
    };
  },
);
