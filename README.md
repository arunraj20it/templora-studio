# Templora Studio

![Templora Studio — visual email builder and Node.js SDK](docs/brand/social.png)

**Build responsive HTML emails visually and render them in Node.js.** Templora Studio pairs a local-first drag-and-drop email builder with a TypeScript SDK for Node.js. Render MJML to HTML and plain text, then test delivery with Nodemailer or Gmail. Start with one of 234 transactional email templates or a blank canvas. No signup, API key or SMTP connection is required to design and preview.

[Quickstart](#run-locally) · [Node.js example](#render-an-email-in-nodejs) · [Template directory](packages/templates/README.md) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

[![Buy me a coffee](docs/brand/coffee.svg)](https://buymeacoffee.com/arunraj.today)

## Run locally

Use Node.js 22.13+ and pnpm 11.10.0. Clone the repository and start the editor.

```sh
git clone https://github.com/arunraj20it/templora-studio.git
cd templora-studio
pnpm install --frozen-lockfile
pnpm build
pnpm dev
```

Open the address printed by Vite. Choose **Templates → Sign-in code**, edit the heading, and switch to the mobile preview. **Export → Editable project** saves a portable copy with its theme and local images.

![Editing a sign-in email with block, alignment and color controls](docs/brand/editor.png)

## What you can build

| Workflow  | Features                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------ |
| Design    | 234 templates, 13 layouts, 18 themes, six design variations, reusable components and contrast controls |
| Integrate | JSON import and export, variable validation, responsive HTML and plain-text output                     |
| Test      | Desktop and mobile previews, optional Gmail or custom SMTP testing with Nodemailer                     |
| Refine    | Local alignment commands and optional AI edits with preview and undo                                   |
| Store     | Local drafts and version history, encrypted settings in local JSON or optional MongoDB                 |

<details>
<summary>Browse the template library</summary>

![Template library with category, topic and design filters](docs/brand/catalog.png)

Search for “interview rescheduled” or filter templates by topic. Choose **Use template** to open an editable copy. See the [design system](docs/template-design.md) and [designer guide](docs/designer.md).

</details>

See the [advanced guide](docs/advanced.md) for AI providers, local Ollama timeouts, SMTP testing and desktop setup. Read [storage and recovery](docs/advanced.md#settings-storage) before clearing site data. Saved credentials depend on the original browser profile.

## Render an email in Node.js

Install [Templora on npm](https://www.npmjs.com/package/@arunraj.today/templora) for 234 templates, 18 themes, the renderer and Nodemailer. Use Node.js 22.13+ and save the example as `preview.mjs`.

```sh
npm install @arunraj.today/templora
```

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

Run `node preview.mjs` and open `preview.html`. No SMTP credentials are needed.

![Default and branded verification emails rendered from the same template](docs/brand/sdk-themes.png)

[Browse all template IDs and variables](docs/template-catalog.md) · [Reuse brand settings and test delivery](packages/templora/README.md)

| Template ID                           | Required fields          | Helper                     |
| ------------------------------------- | ------------------------ | -------------------------- |
| otp-verification, otp-compact         | otp                      | sendOtpEmail               |
| welcome, welcome-note                 | dashboardUrl             | sendWelcomeEmail           |
| password-reset, password-reset-secure | resetUrl                 | sendPasswordResetEmail     |
| account-verification                  | verifyUrl                | sendVerificationEmail      |
| order-confirmation                    | orderId, total, orderUrl | sendOrderConfirmationEmail |

Name is optional and defaults to “there”. Expiry defaults to 5 minutes for OTP and 30 minutes for resets. These values describe validity. Your application must enforce expiration and generate the real codes and links. Pass URLs from trusted domains. The renderer checks HTTPS syntax, not domain ownership.

## Examples and packages

The [all-in-one SDK](packages/templora/README.md) includes the following modules. Install them separately only when you want their individual APIs.

- [Core](packages/core/README.md) validates JSON templates and renders MJML through MRML with plain-text alternatives.
- [Themes](packages/themes/README.md) includes 18 palettes with customizable brand colors and typography.
- [Templates](packages/templates/README.md) provides designs and preview data.
- [Nodemailer](packages/nodemailer/README.md) wraps your transport with typed helpers.

Run `node examples/custom-template/index.mjs` for [a portable invitation](examples/custom-template/invitation.json). Run `node examples/express-app/index.mjs` for a loopback-only preview at [localhost](http://127.0.0.1:3030/preview/welcome).

The [basic example](examples/basic-node/index.mjs) uses a buffered transport. For a deliberate live test only, configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM and EMAIL_TO in your environment and run `node examples/basic-node/index.mjs --send`. Use an authorized test inbox. Port 465 uses implicit TLS. The default port 587 requires STARTTLS. Keep credentials out of templates and source control.

## Verification and release

```sh
pnpm check
pnpm benchmark
pnpm packaging
pnpm smoke
pnpm release:dry
```

Packaging runs build, lint, tests and example generation before packing all five packages into artifacts. The smoke test installs those local archives into a temporary project with local dependency overrides, compiles a strict TypeScript consumer, and creates MIME offline. Dependency installation can access npm. The dry run uses the existing archives. See [release notes and current blockers](docs/release.md).

## Find a template

| Use case           | Start here                                                             |
| ------------------ | ---------------------------------------------------------------------- |
| Authentication     | [OTP verification and password resets](packages/templates/README.md)   |
| Product onboarding | [Render sample emails and preview data](examples/basic-node/index.mjs) |
| Custom designs     | [Editable invitation JSON](examples/custom-template/invitation.json)   |
| Server integration | [Express email preview](examples/express-app/index.mjs)                |

Run `pnpm site:build` after building, then open `artifacts/site/index.html` to search every template by name, topic or ID. Each entry includes a preview and Node.js example.

## Get involved

Read [CONTRIBUTING.md](CONTRIBUTING.md) to propose a template, report rendering issues or improve the editor. Report vulnerabilities through the [security policy](SECURITY.md). Maintainers can follow the [public launch checklist](docs/launch.md) to prepare the template guide.

The source and included template designs are [MIT licensed](LICENSE).

[![Support Templora Studio on Buy Me a Coffee](docs/brand/support.svg)](https://buymeacoffee.com/arunraj.today)
