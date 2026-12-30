import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { templates } from "@arunraj.today/templora-templates";
const requireWeb = createRequire(
  new URL("../apps/web/package.json", import.meta.url),
);
const { chromium } = requireWeb("@playwright/test");
const { preview } =
  await import("../apps/web/node_modules/vite/dist/node/index.js");
const server = await preview({
  root: "apps/web",
  preview: { host: "127.0.0.1", port: 4274, strictPort: true, open: false },
});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.TEMPLORA_BROWSER_PATH,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
  });
  await page.route("**/*", (route) =>
    route.request().url().startsWith("http://127.0.0.1:4274/")
      ? route.continue()
      : route.abort(),
  );
  await page.goto("http://127.0.0.1:4274/templates");
  await page.locator("article").first().waitFor();
  await page.locator("img.logo").evaluate((image) => image.decode());
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "docs/brand/catalog.png" });
  await page
    .getByRole("button", { name: "Edit Sign-in code", exact: true })
    .click();
  await page.locator(".email").getByText("Verify your sign-in").click();
  await page.locator(".quickStyle").waitFor();
  await page.screenshot({ path: "docs/brand/editor.png" });
  const icon = readFileSync("apps/web/public/templora.svg", "utf8");
  const font = readFileSync(
    "apps/web/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    "base64",
  );
  const card = await browser.newPage({
    viewport: { width: 1280, height: 640 },
  });
  await card.setContent(`<!doctype html><style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font})}
*{box-sizing:border-box}body{margin:0;color:#fff;background:radial-gradient(ellipse at 85% 70%,#6a42e4 0%,#30246c 40%,#14142d 76%);font:25px Inter;height:640px;overflow:hidden}
main{position:absolute;inset:0;background-image:radial-gradient(#c5b7ff25 1px,transparent 1px);background-size:24px 24px;padding:68px 74px}
header{display:flex;align-items:center;gap:18px;font-size:38px;letter-spacing:-1.7px;font-weight:690}svg{width:68px;height:68px}h1{font-size:78px;letter-spacing:-4px;line-height:1.04;margin:66px 0 28px;font-weight:720}
em{font-style:normal;color:#7ef5de}p{color:#dedcf6;line-height:1.5;margin:0}footer{position:absolute;bottom:64px;font-size:20px;color:#cfcaef}
article{position:absolute;top:112px;right:98px;background:white;width:356px;border-radius:20px;color:#222345;padding:29px;transform:rotate(6deg);box-shadow:0 24px 58px #09082f55}
article:before{content:"";position:absolute;inset:-18px;border:2px dashed #ddd7ff8a;border-radius:32px}
small{color:#5736c9;font-size:16px;letter-spacing:2px;font-weight:750}h2{letter-spacing:-1px;font-size:34px;margin:27px 0 22px}
b{display:block;font-size:35px;letter-spacing:7px;text-align:center;background:#eeebff;color:#5030c0;padding:16px;border-radius:10px}
i{display:block;background:#e4e5f2;height:9px;border-radius:9px;margin:12px 0}
aside{margin-top:30px;font-size:16px;text-align:center;background:#5836db;color:white;border-radius:10px;padding:16px;font-weight:620}
</style><main><header>${icon}Templora Studio</header><h1>Design emails.<br><em>Ship with code.</em></h1><p>A visual email builder and Node.js SDK<br>for transactional email.</p><footer>${templates.length} templates　·　 TypeScript　·　 MIT licensed</footer>
<article><small>ACCOUNT SECURITY</small><h2>Verify your<br>sign-in</h2><b>482913</b><i style="margin-top:26px"></i><i style="width:74%"></i><aside>Continue to sign in →</aside></article></main>`);
  await card.evaluate(() => document.fonts.ready);
  await card.screenshot({ path: "docs/brand/social.png" });
} finally {
  await browser?.close();
  await server.close();
}
