# @arunraj.today/templora-core

Install with `npm install @arunraj.today/templora-core`. The SDK compiles MJML locally using MRML 2.0.0 and WebAssembly. External MJML includes are disabled.

Transactional email rendering for Node.js 22.13+ with ESM and TypeScript. Includes the Templora template and theme catalogs.

```js
import { Templora } from "@arunraj.today/templora-core";
const studio = new Templora();
const { subject, html, text } = await studio.render("otp-verification", {
  name: "Arun",
  otp: "482913",
  expiresIn: "5 minutes",
});
```

Use `new Templora({ templatesDir, themesDir })` with trusted directories of version 1 JSON files named after their IDs. Local files override built-ins. Pass `{ theme: 'grove' }` as the third render argument to override a theme. Use `await studio.theme(id)` for a validated theme.

For in-memory documents use `await renderTemplate(template, theme, data)`. Import `templateSchema`, `themeSchema`, `dataSchema` and types `Template`, `Theme`, `Data` from `@arunraj.today/templora-core/schema` for validation without the Node renderer. Inputs use literal {{key}} placeholders. Supply HTTPS URLs and strings for codes. Handle rejected promises for invalid data or failed compilation.

## Visual designer documents

Use the current workspace build to render Studio exports. Version 1 files still work with the original schemas. Version 2 templates wrap each existing content block with an ID and optional style overrides. A section contains one to three columns of content blocks.

Import designSchema, paletteSchema, upgradeTemplate and upgradeTheme from `@arunraj.today/templora-core/design`. The upgrade helpers accept v1 or v2 input and validate it. Use `await studio.designTheme(id)` to read the normalized theme. The older theme method reads v1.

```js
import { readFile } from "node:fs/promises";
import { renderTemplate } from "@arunraj.today/templora-core";
const load = async (path) => JSON.parse(await readFile(path, "utf8"));
const email = await renderTemplate(
  await load("email.json"),
  await load("brand.json"),
  { otp: "023456", name: "Arun" },
);
```

Supply all required variables for the selected template. Custom theme files are separate from template files. Reusable blocks export their current content without local links.
