# Templora Studio development and release plan

**Historical proposal.** See [current status](implementation-report.md) for the approved MIT license, workflow files and implementation progress. No license, public repository, package publication, installer, deployment or AI service is authorized by this document.

## First release decision

Ship a local-first email designer that produces useful files even if Templora disappears. Make a portable project the first feature. Prove that a design moves from browser to another clean installation and can be rendered with the SDK before adding a desktop shell. Keep accounts, hosted inference, telemetry and delivery services out of the required path.

| Audience | First useful action | Distribution |
| --- | --- | --- |
| Designer on Windows | Install, launch from Start, choose a template and export | Signed x64 setup EXE from GitHub Releases |
| Developer trying Studio | Run one command and open the editor on localhost | Proposed private-beta launcher, later public `npx @arunraj.today/templora-studio` |
| Application developer | Render JSON with application data or load an HTML file | Four independently installable npm packages, plus standalone HTML and text |
| Contributor | Clone, install from the lockfile, run tests and edit | Public source repository and contribution guide |

The CLI and Windows installer are separate deliverables. Do not make a Windows user install Node, Git, Rust or pnpm. Do not make an SDK consumer install the editor. Prioritize Windows over the launcher if there is capacity for only one new distribution channel.

## Verified starting point

- This folder is a pnpm workspace without a Git repository at its root. No root LICENSE or GitHub workflows were found. GitHub CLI is present. Cargo and rustc were not on PATH in the inspection shell.
- The existing catalog has 24 templates across authentication (8), communication (6), commerce (6) and business (4), with three presets. Preserve all IDs and categories. Add account and notification filters as tags. Introduce marketing as a collection once it has real content. Avoid changing the strict category enum just for navigation.
- The editor already provides manual creation, drag and drop, local history, linked components, variables, themes, assets and IndexedDB. Browser previews use the shared renderer in a worker. The SDK supports version 1 and 2. No replacement editor, renderer or database is needed.
- The current export modal downloads rendered HTML and text with preview data. Template and theme JSON are separate. Import requires a matching theme. A local image prevents template export. These are the principal obstacles to moving a project to another machine.
- All 48 Vitest checks passed during planning. The earlier seven Playwright workflows are the browser regression baseline. The production audit returned 3 high and 10 moderate findings. Treat the current build as a development build pending remediation.
- The four SDK manifests are at 0.1.0. Public npm metadata requests for core, themes, templates, nodemailer and studio under @templora returned 404. This does not verify ownership or reserve a name. No GitHub owner or npm publisher has been established by this inspection.

## Implementation order

Each row is a proposed independently reviewable change. Labels are planning targets, not published versions. Reassess after the first Windows prototype.

| Order | Deliverable | Done when |
| --- | --- | --- |
| 01 | Repository hygiene and reproducible CI | An external contributor builds a clean checkout without private files. CI cannot publish on pull requests. |
| 02 | Portable project JSON and migration tests | A fresh browser imports a custom theme and its design in one action, with matching rendered output and no overwritten designs. |
| 03 | Export and integration UX | Source copy, rich copy with fallback, downloads, Node and Python examples all use the same fixture. Users see which outputs contain sample data. |
| 04 | Public GitHub source and npm SDK release candidate | Ownership, license, metadata, dependency checks, clean install and release rehearsal pass. Publish only on explicit approval. |
| 05 | Windows proof of concept, alongside optional npm launcher | Test offline editing, local storage, file dialogs and worker rendering on a clean Windows VM. Choose installer technology after this test. |
| 06 | Signed Windows beta | The installer, checksums, release notes and rollback steps are verified. Install, upgrade and uninstall are tested with existing drafts. |
| 07 | Optional AI pilot | A local Ollama model creates a validated draft. Existing manual workflows make zero AI requests. |
| 08 | Additional providers and template export formats | Add one adapter at a time after contract, privacy and failure tests. Only claim compatibility for tested integrations. |

Work on dependency remediation and name ownership can run alongside 02 and 03. Public source and binary releases have separate approvals. No AI provider is a prerequisite for the first release.

## 01 · Prepare the repository

1. Confirm the intended GitHub account or organization and repository slug. A proposed slug is `templora-studio`. Check the folder boundary before initializing Git. Review an explicit file inventory before the first commit. Keep .env variants, local npm credentials, signing files, machine paths, build output, caches, personal drafts and test traces out of Git. Commit a redacted .env.example only if needed.
2. Confirm source, template artwork, font and example redistribution rights with the owner. Recommend MIT for a low-friction SDK and designer if approved. Consider Apache-2.0 if explicit patent terms are a priority. Decide how users may redistribute the included template designs in generated email. Record third-party notices and license metadata consistently. Follow [GitHub licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
3. Add LICENSE after approval, CONTRIBUTING.md, SECURITY.md with a private reporting path, CHANGELOG.md, issue and pull-request templates, screenshots with synthetic data, and a short README for users and contributors. Distinguish working features from plans. Remove links to ignored local artifacts from public-facing docs or supply generation instructions.
4. Add a read-only pull-request workflow on Windows and Linux. Pin the existing pnpm version and use Node 24 for the workspace. Check the SDK's declared minimum separately. Run frozen installation, package builds before tests, lint, Vitest, Playwright with an installed browser, packaging, consumer smoke tests and audit. Keep provider keys and signing credentials out of PR jobs. Run a clean-clone rehearsal including paths with spaces. Verify subpath routing before proposing GitHub Pages. BrowserRouter needs an SPA fallback and Vite needs the correct base.
5. Refresh the audit and record affected dependency paths, reachable functionality, fixed releases and regression results. Review the separate cssnano peer warning. Prefer supported upstream changes. Preserve the current high-severity publication gate. Never ignore an advisory simply to pass CI.

## 02–03 · Make exported work portable

Use [the current transfer UI](../apps/web/src/features/templates/Transfer.tsx), [file validation](../apps/web/src/services/files.ts), [versioned schemas](../packages/core/src/design.ts) and [shared compiler](../packages/core/src/compile.ts). Add a separate project envelope with its own format version, rather than putting new fields into the existing strict template schema.

**Proposed project file** — `<name>.templora.json` contains a format discriminator, project format version, existing editable design, matching theme snapshot and optional non-secret design settings. Materialize linked components as snapshots. Preserve variable definitions and warn about real personal data in examples. Never serialize the entire browser database, provider preferences, keys, local paths or blob URLs. Keep existing SDK JSON downloads available. A project file must be unpacked before using renderTemplate.

- Parse limits before reading. Keep the existing 256 KiB limit per SDK document and define a separate bounded project limit. Validate envelope, individual versions, cross-references and IDs before any write. Fail on unsupported versions or fields with a useful path. Never mutate the original import.
- Import into a new draft in a single Dexie transaction. Reuse an identical theme or assign a fresh ID and rewrite its reference on collision. Never overwrite a theme shared by unrelated templates. Verify rollback on quota failure.
- For the first version, require public HTTPS image URLs for portable delivery. Explain missing images before export. Later, add a separate bounded project archive with local assets if truly offline transfer is needed. Validate file types, names, decoded sizes and total extracted bytes. Never embed large images in delivery HTML by default.

| Export choice | Contract |
| --- | --- |
| Editable project | Full portable design and theme. Dynamic values remain editable. |
| SDK template / theme | Existing JSON contracts, including legacy template export when lossless. |
| Rendered HTML / plain text | Final output with the selected values. Show a confirmation for sample OTPs, reset links and other sensitive examples. |
| Copy HTML source | Place markup on the clipboard as text. Offer download if clipboard access fails. |
| Copy formatted content | Offer sanitized text/html plus text/plain where supported. Clients may strip layout and links. Do not promise exact Gmail or Outlook paste fidelity. |
| Dynamic HTML for a target platform | Later, explicit target dialect with field mapping, escaping and test sends. Never infer placeholders by replacing sample text in finished HTML. |

**Dynamic data decision.** Keep JSON plus runtime rendering as the reliable portable path. For a requested HTML dialect, generate explicit placeholder tokens from the structured document, test the compiled links and text, and reject unsupported contexts. A URL variable requires destination validation at substitution time. Never weaken the core HTTPS rule to make placeholders work. Include the subject separately when a target expects it.

**Integration examples.** Use the actual APIs. A built-in renders with `await new Templora().render("welcome", {name: "Arun", dashboardUrl: "https://example.com/home"})`. An exported design uses `await renderTemplate(design, theme, data)`. Both return subject, html and text. Keep Nodemailer optional and test through its stream transport. Add a Python standard-library example that reads rendered HTML and text, constructs an EmailMessage with both alternatives and writes an offline .eml fixture. Make SMTP an explicit opt-in. Flask, Django, PHP and Java can consume the rendered files. Do not present preview HTML as a safe runtime interpolation engine.

**Acceptance fixture.** Customize an OTP design with a new theme, a two-column section, a reusable footer, a dynamic HTTPS button and a leading-zero code. Export, import into an empty profile, edit, reload and render in Node using different data. Compare HTML structure, subject, URL and plain text. Check both v1 and v2, collisions, invalid files, reserved variable names, unavailable clipboard and missing assets. Run all 24 catalog designs.

## 04 · GitHub and npm publication

Keep the private root and web app private in npm terms. Their source can be public on GitHub. Publish only the four intended SDK packages in dependency order, themes and templates first, then core and nodemailer. Keep the future launcher out of the SDK release until its own checks pass.

- Verify scope membership, 2FA, publisher roles and all names before changing imports or printing installation claims. Confirm package version availability immediately before release. Add repository URL and subdirectory, homepage, bugs, license, keywords and release notes to each package.
- Keep pnpm for workspace build and pack. Run `pnpm packaging`, `pnpm smoke`, `pnpm release:dry` and the browser suite. Inspect every tarball including declaration exports, license, README and absence of credentials. The current smoke test overrides local dependencies. Add a second consumer test against the registry after release without overrides.
- The current [publish script](../scripts/publish.mjs) invokes pnpm with public access and bypasses Git checks. Do not run it unchanged for a beta. Require a clean tagged commit and approved release environment. Build once, checksum the tested tarballs, and publish those exact files. Use explicit prerelease versions and the next dist-tag. Ensure internal prerelease dependency ranges resolve together. Verify the tag and package versions before advancing latest.
- Prefer [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) with a GitHub-hosted workflow, narrowly scoped OIDC permissions and the supported npm CLI. Configure and verify each package separately. Plan the first authorized publication and subsequent trusted releases separately. Do not commit a registry token. Only the release job needs publishing rights.
- Record partial completion if a release fails. Check package versions and integrity before retrying unpublished archives. Do not overwrite a published version. For regressions, restore the prior stable tag if appropriate and publish a new fixed version. Keep a changelog and migration instructions.

## 05–06 · Easy setup and Windows delivery

**Recommended prototype** — a small Tauri 2 wrapper in apps/desktop around the existing apps/web/dist build. Keep the existing React UI, core renderer and MJML worker. Use restricted native commands only for files, optional credentials and future provider calls. No Vite dev server, Node runtime or SMTP configuration should be needed on an end user's machine.

| Option | Use | Trade-off to measure |
| --- | --- | --- |
| Tauri 2 with NSIS setup EXE | Primary Windows beta | Rust and Windows build tooling for maintainers, WebView2 deployment and browser API differences |
| Electron | Fallback if worker, clipboard or WebView2 requirements fail | Bundled browser and an additional runtime to update |
| npm launcher | Developers already using Node | Requires Node, a stable loopback origin and browser storage |
| Installed web app | Later, if an HTTPS site is approved | Requires hosting, update strategy and separate browser data |

**Windows test plan.** Build on a Windows runner with [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). Start with an x64 per-user [NSIS installer](https://v2.tauri.app/distribute/windows-installer/). Offer an offline WebView2 installer variant only if tested. A setup EXE installs the app. It is different from a single portable executable. Defer MSI, ARM64, portable builds and auto-update until demand is clear.

Verify a clean standard-user VM with no Node or Rust, correct icons and Start menu entry, first launch with and without network, navigation after reload, worker loading, file import and Save As, rich clipboard, keyboard shortcuts, image handling, high DPI, Windows paths with spaces and non-English names. Keep a stable application identifier across upgrades. Test existing drafts through upgrade, backup, restore, uninstall and rollback. Browser IndexedDB is separate from desktop storage. Use the project file to move between them. Do not silently erase drafts.

Before public distribution confirm the publisher identity and signing budget, sign and timestamp app and installer, verify signatures, publish SHA-256 sums and attach assets to a versioned GitHub Release. Explain prerequisites and data retention. Follow [Windows signing guidance](https://v2.tauri.app/distribute/sign/windows/). Do not advise users to disable Windows protections.

**Launcher contract.** A future @arunraj.today/templora-studio package serves the built assets on loopback only, opens the default browser and supports a no-open flag. Use a predictable origin so IndexedDB drafts stay discoverable. If busy, verify the existing Studio instance or explain the port conflict before switching origins. Serve only the packaged static files. No arbitrary filesystem access or provider proxy by default. Test outside the monorepo.

## 07–08 · Optional AI on the same editor path

Keep New email and Browse templates first. Add Generate only when a working adapter is available. Put provider management under Settings and integration recipes next to Export. Preserve the current dashboard and existing editor routes.

- Reuse TemplateProvider.generate from [the core schema](../packages/core/src/schema.ts). A separate optional adapter layer can provide connection tests, model discovery, cancellation and structured error codes. Keep provider SDKs outside core, themes, templates and nodemailer.
- Begin with local Ollama and mocked HTTP responses. Add one OpenAI-compatible adapter next, then Gemini and Anthropic when requested. Use declarative request and response mappings for compatible endpoints. Never execute provider-supplied code.
- Keep credentials outside the browser database, Vite environment, URLs, logs and exports. Prefer an OS credential store behind narrowly scoped desktop commands or an explicitly configured user-operated service. Keep browser-only editing fully useful without either. Do not make the public static build a secret holder. Show endpoint, model and payload scope before sending. Require user approval for remote destinations and reject unsafe redirects. Never send the whole workspace.
- Accept bounded structured JSON only. Reject generated raw HTML blocks for the first pilot. Validate schema, URLs, themes and variable references. Review remote image and link destinations before loading them. Create a new draft using the existing copy and edit path. Regenerate as a separate candidate to preserve manual edits.
- Verify offline operation, unavailable models, invalid credentials, timeouts, cancellation, malformed or oversized responses, secret redaction, unsupported URLs, interrupted writes and successful editing after generation. Run the entire manual suite with providers disabled.

## Decisions before public release

1. Confirm the GitHub owner, repository slug and control of the npm scope.
2. Approve the code and template licensing terms and copyright holder.
3. Confirm Windows x64 as the first supported desktop target, whether an offline installer is necessary, and the signing budget.
4. Approve publication separately for the source, npm packages and installer. No deployment or outbound model connection is implied by this plan.
