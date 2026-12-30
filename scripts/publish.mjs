import { execFileSync } from "node:child_process";
import { packages } from "./packages.mjs";
function pnpm(...args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    stdio: "inherit",
  });
}
const dry = process.argv.includes("--dry-run");
if (!dry) pnpm("audit", "--prod", "--audit-level", "high");
for (const { file } of packages)
  pnpm(
    "publish",
    file,
    ...(dry ? ["--dry-run"] : []),
    "--access",
    "public",
    "--no-git-checks",
    "--registry=https://registry.npmjs.org/",
  );
