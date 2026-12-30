import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { templates } from "@arunraj.today/templora-templates";
const read = (file) => readFileSync(file, "utf8");
const directory = resolve("artifacts/site");
const home = read(resolve(directory, "index.html"));
const catalog = JSON.parse(home.match(/id="catalog">([^<]+)/)[1]);
const pages = new Set([
  "index.html",
  ...catalog.map(([, , url]) => url.split("#")[0]),
]);
const map = read(resolve(directory, "sitemap.xml"));
const titles = new Set();
const anchors = new Set();
for (const name of pages) {
  const file = resolve(directory, name);
  const html = read(file);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert(title && !titles.has(title), name);
  titles.add(title);
  const schema = JSON.parse(
    html.match(/type="application\/ld\+json">([^<]+)/)[1],
  );
  assert(schema.description.length > 25);
  if (process.env.TEMPLORA_SITE_URL) {
    const url = new URL(
      name.replace("index.html", ""),
      process.env.TEMPLORA_SITE_URL.replace(/\/+$/, "") + "/",
    ).href;
    assert.equal(schema.url, url);
    assert(map.includes("<loc>" + url + "</loc>"));
    assert(html.includes('rel="canonical" href="' + url + '"'));
    assert(html.includes('property="og:image"'));
    assert(!html.includes('content="noindex"'));
  } else assert(html.includes('content="noindex"'));
  for (const [, link] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    if (!link.startsWith("https://"))
      assert(existsSync(resolve(dirname(file), link.split("#")[0])), link);
  }
  for (const [, id] of html.matchAll(/<article id="([^"]+)"/g))
    anchors.add(name + "#" + id);
}
assert.equal(catalog.length, templates.length);
assert.equal(anchors.size, templates.length);
for (const [, , url] of catalog) assert(anchors.has(url), url);
const readme = read("README.md");
assert.equal(
  readme.split("https://buymeacoffee.com/arunraj.today").length - 1,
  2,
  "Keep both support links in the README",
);
for (const [, link] of readme.matchAll(/\]\(([^)#]+)\)/g)) {
  if (!link.startsWith("http")) assert(existsSync(link), link);
}
console.log(
  "Verified",
  titles.size,
  "pages and",
  anchors.size,
  "template links.",
);
