import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { Templora } from "@arunraj.today/templora-core";
import { templates, templateTopics, previewData } from "@arunraj.today/templora-templates";

const out = "artifacts/site";
const repo = process.env.GITHUB_REPOSITORY;
if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo))
  throw Error("Invalid repository slug");
const github = repo ? "https://github.com/" + repo : "";
const root = process.env.TEMPLORA_SITE_URL;
const base = root ? new URL(root.replace(/\/+$/, "") + "/") : null;
if (
  base &&
  (base.protocol !== "https:" ||
    base.search ||
    base.hash ||
    base.username ||
    base.password)
)
  throw Error("Use a public HTTPS site URL");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const groups = Object.groupBy(
  templates,
  (t) => templateTopics[t.id] ?? "Essentials",
);
const urls = [];
mkdirSync(out, { recursive: true });
const put = (path, data) => writeFileSync(out + "/" + path, data);
for (const name of ["editor.png", "social.png"])
  copyFileSync("docs/brand/" + name, out + "/" + name);
copyFileSync("apps/web/public/templora.svg", out + "/templora.svg");
copyFileSync("site/style.css", out + "/style.css");
copyFileSync("site/search.js", out + "/search.js");
const catalog = templates.map((t) => {
  const name = templateTopics[t.id] ?? "Essentials";
  return [t.name, name, slug(name) + "/index.html#" + t.id];
});
copyFileSync("LICENSE", out + "/license.txt");
put(".nojekyll", "");
function page(path, title, description, body, items) {
  const link = base ? new URL(path, base).href : null;
  const home = path ? "../" : "./";
  const structured = {
    "@context": "https://schema.org",
    "@type": items ? "CollectionPage" : "SoftwareSourceCode",
    name: items ? title : "Templora Studio",
    description,
    ...(link ? { url: link, license: new URL("license.txt", base).href } : {}),
    ...(items
      ? {
          mainEntity: {
            "@type": "ItemList",
            itemListElement: items.map((t, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: t.name,
              ...(link ? { url: link + "#" + t.id } : {}),
            })),
          },
        }
      : {
          programmingLanguage: "TypeScript",
          ...(github ? { codeRepository: github } : {}),
        }),
  };
  mkdirSync(out + "/" + path, { recursive: true });
  if (link) urls.push(link);
  put(
    path + "index.html",
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="icon" href="${home}templora.svg"><link rel="stylesheet" href="${home}style.css">
<meta name="theme-color" content="#5938df"><meta property="og:type" content="website"><meta property="og:site_name" content="Templora Studio">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
${
  link
    ? `<link rel="canonical" href="${esc(link)}"><meta property="og:url" content="${esc(link)}">
<meta property="og:image" content="${esc(new URL("social.png", base))}"><meta property="og:image:width" content="1280"><meta property="og:image:height" content="640">
<meta property="og:image:alt" content="Templora Studio visual email builder and Node.js SDK"><meta name="twitter:card" content="summary_large_image">`
    : '<meta name="robots" content="noindex">'
}
<script type="application/ld+json">${JSON.stringify(structured).replaceAll("<", "\\u003c")}</script>
</head><body><header><a class="word" href="${home}index.html"><img width="38" height="38" alt="" src="${home}templora.svg">Templora Studio</a><nav><a href="${home}index.html#templates">Templates</a><a href="${home}index.html#start">Quickstart</a>${github ? `<a href="${github}">GitHub ↗</a>` : ""}</nav></header>
<main>${body}</main><footer>Templora Studio · <a href="${home}license.txt">MIT license</a> · <a href="${home}index.html#templates">Browse templates</a></footer></body></html>`,
  );
}
page(
  "",
  "Templora Studio – Open-source email builder and Node.js SDK",
  `Design responsive HTML emails visually or render ${templates.length} transactional email templates with Node.js, TypeScript and MJML. Preview locally and export JSON.`,
  `<section class="hero"><div><small>OPEN SOURCE　/　MIT</small><h1>Design emails.<br><em>Ship with code.</em></h1><p>Build responsive transactional emails in a local visual editor. Render the same templates in Node.js and deliver them through your own mail service.</p>
<a class="primary" href="#start">Run locally →</a> <a href="#templates">Explore ${templates.length} templates</a></div>
<a href="editor.png"><img class="shot" src="editor.png" width="1440" height="940" alt="Editing a verification email in Templora with a block library, canvas and style controls"></a></section>
<section id="templates"><small>TEMPLATE DIRECTORY</small><h2>Start with the email you need</h2><p>Browse by use case. Each example includes a preview, sample values and a Node.js snippet.</p><input id="search" type="search" hidden aria-label="Find an email template" placeholder="Search by template name, ID or topic"><div id="count" role="status"></div><div id="results" class="grid"></div>
<script type="application/json" id="catalog">${JSON.stringify(catalog).replaceAll("<", "\\u003c")}</script><script defer src="search.js"></script>
<div class="grid" id="topics">${Object.entries(groups)
    .map(
      ([name, list]) =>
        `<a href="${slug(name)}/index.html"><strong>${esc(name)} ↗</strong><span>${esc(list[0].name)} + ${list.length - 1} more</span></a>`,
    )
    .join("")}</div></section>
<section id="start"><small>DEVELOPER QUICKSTART</small><h2>Render emails in Node.js</h2><p>Install the <a href="https://www.npmjs.com/package/@arunraj.today/templora-core">TypeScript SDK</a> and choose a template above for a runnable example.</p><pre><code>npm install @arunraj.today/templora-core</code></pre><h2>Run the editor locally</h2><p>Use Node.js 22.13+ and pnpm 11.10.0. ${github ? `<a href="${github}">Get the source on GitHub</a>.` : "Open the project folder."}</p>
<pre><code>${github ? `git clone ${github}.git\ncd ${repo.split("/")[1]}\n` : ""}pnpm install --frozen-lockfile
pnpm build
pnpm dev</code></pre><p>Open the address printed by Vite. Choose a template, edit the blocks and export HTML, plain text or an editable project. Run <code>pnpm example</code> to generate offline previews. SMTP and AI connections are optional.</p></section>`,
);
const studio = new Templora();
for (const [name, list] of Object.entries(groups)) {
  const cards = [];
  for (const t of list) {
    const data = previewData(t.id);
    const { subject, html } = await studio.render(t.id, data);
    const code = `import { Templora } from "@arunraj.today/templora-core";\nconst studio = new Templora();\nconst { subject, html, text } = await studio.render(\n  "${t.id}",\n  ${JSON.stringify(data, null, 2).replaceAll("\n", "\n  ")}\n);`;
    cards.push(`<article id="${t.id}"><small>${esc(t.id)}</small><h2><a href="#${t.id}">${esc(t.name)}</a></h2><p>${esc(t.description)}</p><p><strong>Subject</strong> · ${esc(subject)}</p>
<details><summary>Preview email</summary><iframe loading="lazy" title="${esc(t.name)} preview" sandbox="" srcdoc="${esc(html)}"></iframe></details>
<details><summary>Render in Node.js</summary><pre><code>${esc(code)}</code></pre></details></article>`);
  }
  page(
    slug(name) + "/",
    name + " email templates | Templora Studio",
    `Preview ${list.length} ${name.toLowerCase()} email templates including ${list
      .slice(0, 3)
      .map((t) => t.name)
      .join(", ")}. Includes Node.js examples.`,
    `<section><small><a href="../index.html#templates">← ALL TEMPLATES</a></small><h1>${esc(name)}<br><em>email templates</em></h1><p>${list.length} editable designs · Examples use synthetic data and the <a href="../index.html#start">Node.js SDK</a>.</p><nav class="jump">${list.map((t) => `<a href="#${t.id}">${esc(t.name)}</a>`).join("")}</nav></section>${cards.join("")}`,
    list,
  );
}
put(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => "<url><loc>" + esc(url) + "</loc></url>").join("")}</urlset>`,
);
put(
  "robots.txt",
  base
    ? "User-agent: *\nAllow: /\nSitemap: " + new URL("sitemap.xml", base) + "\n"
    : "User-agent: *\nDisallow: /\n",
);
console.log(
  "Built",
  Object.keys(groups).length + 1,
  "pages with",
  templates.length,
  "previews",
  base?.href ?? "(local preview, indexing disabled)",
);
