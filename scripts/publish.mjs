import { execFileSync } from "node:child_process";
import { packages } from "./packages.mjs";
function pnpm(...args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    stdio: "inherit",
  });
}
const dry = process.argv.includes("--dry-run");
const registry = "--registry=https://registry.npmjs.org/";
if (!dry) {
  pnpm("audit", "--prod", "--audit-level", "high", registry);
  const account = execFileSync(
    process.execPath,
    [process.env.npm_execpath, "whoami", registry],
    { encoding: "utf8" },
  ).trim();
  if (
    !account ||
    packages.some(({ name }) => !name.startsWith("@" + account + "/"))
  )
    throw Error("Sign in to npm as the owner of the personal package scope.");
}
for (const { file } of packages)
  pnpm(
    "publish",
    file,
    ...(dry ? ["--dry-run"] : []),
    "--access",
    "public",
    "--no-git-checks",
    registry,
  );
