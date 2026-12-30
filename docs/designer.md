# Templora Studio visual designer

## Run and edit

Use Node 24 and the pinned pnpm version. From the repository root run `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm dev`. Open the local address Vite prints. Keep the same hostname, port and browser profile to access existing data. The app runs without a backend or login. For static hosting, serve apps/web/dist with a fallback to index.html for editor routes.

1. Choose New email or a template from the gallery. Opening a built-in creates a new local copy. Find copies in My templates. The three-dot menu next to the title supports renaming, restoring a built-in copy and saving as a new design.
2. Click a component to append it, or drag it onto the gap between blocks. The six-dot handle moves a block. Use Move up and Move down or the Move to menu for keyboard access. Sections contain one to three columns. Columns hold content blocks. Deeper section nesting is rejected to keep MJML layouts valid.
3. Select Email in Properties to change the name, description, subject, category or width. Open Preview data to manage variables. Examples drive the preview and HTML downloads. The SDK requires actual values for required fields without defaults.
4. Apply a theme from the inspector. Theme changes flow to inherited properties. Reset to theme removes local style overrides. Edit built-ins by customizing a copy. Theme changes and updates to linked blocks require confirmation when they affect other designs.
5. Save component adds a block to the library. Insert Linked to opt into updates, or Copy for an independent snapshot. Update linked copies validates and writes affected designs together. If a referenced variable is missing from another design, the transaction fails. Add that variable before retrying. Detach breaks the component link. Theme inheritance still applies.
6. Add an Image and open Upload or choose image. The library accepts JPEG, PNG or WebP up to 5 MiB. Local blobs appear on the editing canvas. Replace them with publicly accessible HTTPS URLs for final previews and export. Never include private tokens in image URLs.
7. Switch between Edit, Desktop, Mobile, HTML and Text. The canvas prioritizes editing and can differ from final output. Custom HTML is displayed as source in Edit. The shared renderer sanitizes it for final output. Use the compiled preview to check layout.
8. For a complete backup, follow the [editable project guide](advanced.md). For SDK use, download template JSON and the matching theme JSON. Import custom themes before their templates. JSON is limited to 256 KiB per file. A template export contains component snapshots. IndexedDB links, history and asset files stay on the originating device. HTML and text include actual preview values.

## Architecture and migration

The private web workspace uses React, Vite, React Router, Tailwind, locally maintained shadcn-style controls, Lucide icons, Zustand, React Hook Form, dnd-kit and Dexie. The app has no dependency on the Nodemailer adapter. Data flows from the shared template and theme packages through core validation into an editing document. Browser and Node invoke the same core compiler with platform-specific MJML distributions. Vite loads the browser compiler in a dedicated worker. Responses are correlated by ID, preview requests are debounced for 180 ms, and stale responses are ignored. A sandboxed iframe receives compiled HTML.

- Version 1 remains the original strict interchange format. Existing inputs pass through upgradeTemplate and upgradeTheme into normalized copies. No input file is rewritten. Legacy template export is available only when it can preserve the design. Older SDK builds cannot consume version 2.
- Version 2 adds stable IDs, local style overrides, layout columns, labels and expanded theme options. The validator checks IDs, URL syntax, variable references and the 80-node budget. Template width is 320–800 px and defaults to 600 px. Unknown schema versions and extra fields fail validation.
- Browser metadata and component links live in IndexedDB separately from the portable JSON. Changes autosave after 450 ms. A transaction advances the revision and then changes the status to Saved. Revisions count writes. Undo and redo use an in-memory history of up to 50 edits, grouping related typing within 850 ms. Reload clears undo history. Pending navigation uses a session storage recovery copy. Avoid concurrent edits in multiple tabs.
- Drafts may temporarily be invalid, for example while typing a URL. Fix validation errors before exporting. Clearing browser data removes local work. Back up important designs and themes separately.

## Checks

Run `pnpm check` for strict production builds, lint, Vitest, and fixture generation. Run `pnpm --filter @templora/web e2e` after building, using Chrome on Windows or the Playwright Chromium installation. Run `pnpm packaging` and `pnpm smoke` for the four publishable packages. The private app is excluded from the package archives.

## Manual email compatibility checklist

Generate representative HTML and matching text with `pnpm example`. Use the OTP, welcome, order and invoice fixtures in artifacts/preview plus a two-column editor export. Use authorized test inboxes and sample values. Record client version, date and screenshots for each test.

- [ ] Gmail web and mobile show the CTA, code, spacing and plain-text alternative.
- [ ] Outlook for Windows and Outlook web display legible fallback fonts and usable links. Check table widths and rounded-corner fallbacks.
- [ ] Apple Mail on macOS and iOS shows readable colors, long content and scaled images.
- [ ] At 320, 375 and 600 px, columns stack correctly and text remains readable.
- [ ] Images disabled still leave helpful alt text. Verify HTTPS links and hosted images.
- [ ] Verify dark mode, keyboard navigation, long translated content and text-only output.

Automated markup checks and browser screenshots do not establish live inbox compatibility.
