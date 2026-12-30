import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { renderEmail } from "@arunraj.today/templora";
const requireWeb = createRequire(
  new URL("../apps/web/package.json", import.meta.url),
);
const { chromium } = requireWeb("@playwright/test");
const browser = await chromium.launch({
  executablePath: process.env.TEMPLORA_BROWSER_PATH,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1240, height: 720 },
    deviceScaleFactor: 1,
  });
  await page.route(/^https?:/, (route) => route.abort());
  const example = {
    template: "otp-verification",
    variables: { name: "Ava", otp: "004591", expiresIn: "5 minutes" },
  };
  const first = await renderEmail(example);
  const second = await renderEmail({
    ...example,
    brand: { companyName: "Ember Labs" },
    colors: { primary: "#AC241A", secondary: "#571318", background: "#FFF2CC" },
    typography: { fontFamily: "Georgia", headingSize: 32 },
    styles: {
      header: { color: "#AC241A" },
      otp: { background: "#FFD34D", color: "#571318", radius: 12 },
    },
  });
  const font = readFileSync(
    "apps/web/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    "base64",
  );
  const model = (number, label, color, email) =>
    `<section><h2><span>${number}</span> ${label}</h2><div style="background:${color}"><iframe sandbox title="${label}" srcdoc="${email.html.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"></iframe></div></section>`;
  await page.setContent(`<!doctype html><style>
 @font-face{font-family:Inter;src:url(data:font/woff2;base64,${font})}
 body{background:#181633;color:#fff;font:18px Inter;padding:28px 34px;margin:0}
 header{display:flex;align-items:center;gap:14px;padding:0 0 18px;border-bottom:1px solid #ffffff33;font-weight:640}
 header svg{width:42px;height:42px}
 code{margin-left:auto;font-size:19px;color:#88ead7}
 main{display:grid;grid-template-columns:1fr 1fr;gap:24px}
 h2{font-size:24px;letter-spacing:-.8px;margin:24px 0 16px;font-weight:650}
 span{color:#a69dfd;margin-right:8px;font-size:18px}
 div{border-radius:16px;overflow:hidden;padding:24px 0;}
 iframe{display:block;width:100%;height:508px;border:none}
 </style><header>${readFileSync("apps/web/public/templora.svg", "utf8")}Templora Studio<code>otp-verification</code></header><main>${model("01", "Default theme", "#EEF3FC", first)}${model("02", "Custom colors and typography", "#FFF2CC", second)}</main>`);
  await page.evaluate(() => document.fonts.ready);
  for (const frame of page.frames().slice(1)) {
    await frame.getByText("004591").waitFor();
    if (
      await frame.evaluate(
        () => document.documentElement.scrollHeight > innerHeight,
      )
    )
      throw Error("Preview clipped");
  }
  await page.screenshot({ path: "docs/brand/sdk-themes.png", fullPage: true });
  for (const name of ["coffee", "support"]) {
    await page.setContent(
      "<style>body{margin:0;background:transparent}</style>" +
        readFileSync("docs/brand/" + name + ".svg", "utf8"),
    );
    await page
      .locator("svg")
      .screenshot({
        path: "docs/brand/" + name + ".png",
        omitBackground: true,
      });
  }
} finally {
  await browser.close();
}
