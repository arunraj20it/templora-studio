![Templora Studio](https://raw.githubusercontent.com/arunraj20it/templora-studio/main/docs/brand/social.png)

# Templora for Node.js

Pick one of **234 email templates**, fill in its variables and match your brand. One install includes 18 themes, TypeScript declarations and Nodemailer. Render locally or pass the result to your existing email provider.

[Template directory](https://github.com/arunraj20it/templora-studio/blob/main/docs/template-catalog.md) · [Visual editor](https://github.com/arunraj20it/templora-studio#run-locally) · [Report an issue](https://github.com/arunraj20it/templora-studio/issues) · [MIT](https://github.com/arunraj20it/templora-studio/blob/main/LICENSE)

[![Buy me a coffee](https://raw.githubusercontent.com/arunraj20it/templora-studio/main/docs/brand/coffee.png)](https://buymeacoffee.com/arunraj.today)

## Preview your first email

Use Node.js 22.13 or newer with ES modules. Run this in your application directory.

```sh
npm install @arunraj.today/templora
```

Save the example as `preview.mjs`, run `node preview.mjs` and open `preview.html`. This works offline without a mail account. To see the original design, keep only `template` and `variables`.

```js
import { writeFile } from "node:fs/promises";
import { renderEmail } from "@arunraj.today/templora";

const email = await renderEmail({
  template: "otp-verification",
  variables: { name: "Ava", otp: "004591", expiresIn: "5 minutes" },
  brand: { companyName: "Ember Labs" },
  colors: { primary: "#AC241A", secondary: "#571318", background: "#FFF2CC" },
  typography: { fontFamily: "Georgia", headingSize: 32 },
  styles: {
    header: { color: "#AC241A" },
    otp: { background: "#FFD34D", color: "#571318", radius: 12 },
  },
});

await writeFile("preview.html", email.html);
console.log(email.subject, email.text);
```

![The same verification email with the default blue theme and a custom red heading, Georgia type and yellow code panel](https://raw.githubusercontent.com/arunraj20it/templora-studio/main/docs/brand/sdk-themes.png)

Keep codes as strings to preserve leading zeros. Your application generates codes and links and enforces their expiry. Use trusted HTTPS destinations.

## Find a template and its inputs

[Browse every ID, required field and optional field](https://github.com/arunraj20it/templora-studio/blob/main/docs/template-catalog.md) or search by words in the template name, topic, description or category.

```js
import {
  getTemplate,
  listTemplates,
  listThemes,
  previewData,
} from "@arunraj.today/templora";

console.table(listTemplates("interview rescheduled"));
console.table(listThemes().map(({ id, name }) => ({ id, name })));
console.log(getTemplate("welcome").variables);
console.log(previewData("welcome")); // Sample values for previews only
```

| Template               | Required variables       | Optional        |
| ---------------------- | ------------------------ | --------------- |
| `otp-verification`     | otp                      | name, expiresIn |
| `welcome`              | dashboardUrl             | name            |
| `password-reset`       | resetUrl                 | name, expiresIn |
| `account-verification` | verifyUrl                | name            |
| `order-confirmation`   | orderId, total, orderUrl | name            |

Unknown IDs, undeclared variables, missing required values and invalid styles cause errors. Handle rejected renders before queuing a message. Avoid logging real codes or reset URLs.

## Reuse a brand across templates

Create one client per brand. Each call can override individual values without changing the next email.

```js
import { createTemplora } from "@arunraj.today/templora";

const shop = createTemplora({
  theme: "harbor",
  brand: { companyName: "Ember Labs" },
  colors: { primary: "#253EB4" },
  typography: { fontFamily: "Verdana", bodySize: 16 },
  styles: { button: { align: "center", radius: 8 } },
});

const welcome = await shop.renderEmail({
  template: "welcome",
  variables: { name: "Ava", dashboardUrl: "https://example.com/home" },
});
const receipt = await shop.renderEmail({
  template: "order-confirmation",
  variables: {
    orderId: "A-162",
    total: "$42",
    orderUrl: "https://example.com/orders/162",
  },
  colors: { primary: "#146047" },
});
console.log(welcome.subject, receipt.subject);
```

| Option            | What it controls                                                                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `theme`           | Start with a palette from `listThemes()`. Omit to use the design's default.                                                                                       |
| `brand`, `footer` | Set companyName, logo, website or contact. Supply footer copy to override the company name.                                                                       |
| `colors`          | Use six-digit hex values for primary, secondary, background, surface, text, muted, border and highlight.                                                          |
| `typography`      | Choose Arial, Georgia, Tahoma or Verdana. Set headingSize, bodySize, lineHeight or body weight such as `"600"`.                                                   |
| `styles`          | Target a block type such as header, text, card, otp, button or footer. Explicit block settings take precedence over general typography, including inside columns. |

Palette changes affect blocks using the corresponding theme color. If a design uses a fixed color, set that block's `color` or `background` in `styles`. TypeScript users can import `EmailOptions`, `EmailStyle` and `Email` as types.

## Test delivery without sending

Every render returns `{ subject, html, text }`. This example creates a multipart message on disk. Open it in a desktop mail client to inspect the result.

```js
import { writeFile } from "node:fs/promises";
import { createTransport, renderEmail } from "@arunraj.today/templora";

const transport = createTransport({ streamTransport: true, buffer: true });
const email = await renderEmail({
  template: "welcome",
  variables: { name: "Ava", dashboardUrl: "https://example.com/home" },
});
const result = await transport.sendMail({
  from: "hello@example.com",
  to: "ava@example.com",
  ...email,
});
await writeFile("welcome.eml", result.message);
```

For SMTP, replace the buffered transport with your server configuration and use authorized sender and recipient addresses. Keep credentials in server-side environment variables. The [delivery example](https://github.com/arunraj20it/templora-studio/blob/main/examples/basic-node/index.mjs) shows port 465, STARTTLS on 587 and an explicit send flag. You can also use your provider's own SDK with the rendered subject, HTML and text.

## Explore Studio

![Templora Studio template gallery](https://raw.githubusercontent.com/arunraj20it/templora-studio/main/docs/brand/catalog.png)

[Run the visual editor from GitHub](https://github.com/arunraj20it/templora-studio#run-locally) to edit blocks, preview layouts and export JSON. The npm package runs in your Node.js application. It also exports `Templora`, `renderTemplate` and `createTemploraTransport` for existing integrations. The [individual packages](https://github.com/arunraj20it/templora-studio#examples-and-packages) remain available separately.

[![Support Templora Studio on Buy Me a Coffee](https://raw.githubusercontent.com/arunraj20it/templora-studio/main/docs/brand/support.png)](https://buymeacoffee.com/arunraj.today)
