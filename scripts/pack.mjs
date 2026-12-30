import { execFileSync } from "node:child_process";
import { packages } from "./packages.mjs";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
execFileSync(
  process.execPath,
  [
    process.env.npm_execpath,
    "--filter",
    "./packages/*",
    "-r",
    "pack",
    "--pack-destination",
    process.cwd() + "/artifacts",
  ],
  { stdio: "inherit" },
);
for (const pkg of packages) {
  const manifest = JSON.parse(
    execFileSync("tar", ["-xOf", pkg.file, "package/package.json"], {
      encoding: "utf8",
    }),
  );
  if (
    manifest.name !== pkg.name ||
    manifest.license !== "MIT" ||
    manifest.version !== pkg.version ||
    JSON.stringify(manifest).includes("workspace:")
  )
    throw new Error("Invalid package " + pkg.name);
  const files = execFileSync("tar", ["-tf", pkg.file], {
    encoding: "utf8",
  }).split(/\r?\n/);
  for (const path of [
    "README.md",
    "LICENSE",
    ...Object.values(manifest.exports).flatMap((entry) =>
      Object.values(entry).map((value) => value.slice(2)),
    ),
  ]) {
    if (!files.includes("package/" + path))
      throw new Error("Missing " + pkg.name + "/" + path);
  }
}
