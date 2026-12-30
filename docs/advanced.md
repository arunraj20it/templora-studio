# Advanced designer guide

## Start without AI

Run the [workspace setup](../README.md) and open New email or edit a built-in design. Drafts autosave to IndexedDB in this browser profile. Changing origin, switching to the desktop app or clearing site data changes which drafts are available. Export backups regularly.

## Optional generation and editing

### Gemini availability

Use **Test connection** for model discovery and **Test model** for a short JSON generation check. A successful connection does not guarantee available generation capacity. For [HTTP 503](https://aistudio.google.com/docs/api-errors), Studio retries the same request up to twice with increasing delays within the original timeout. It respects Retry-After when the browser can read that header. Cancel stops pending retries. If the error persists, try again later or choose another available model. Studio never switches models automatically.

### Ollama

Enter the server root in AI providers → Ollama. Choose **Test connection** to list models and **Test model** to run a short JSON request on the selected model. Choose a model from your server or enter its ID. Thinking follows the server default unless you select Disable for native Ollama. Previously saved Automatic settings now follow the server default. Save the connection. Only final answer content is used. See [Ollama thinking controls](https://docs.ollama.com/capabilities/thinking).

Native JSON generation uses a [structured output schema](https://docs.ollama.com/capabilities/structured-outputs) for email content. Studio supplies IDs, brand, signature and theme metadata, then validates the result. Turn JSON mode off for older servers without schema support. The model must then follow the full design specification in the prompt. The assistant requests a separate edit patch.

The server root, /api, /api/tags and /api/chat select native chat. Use /api/generate for native completions or /v1 for OpenAI-compatible gateways. Preserve any gateway path prefix. Request streaming responses if your gateway needs incremental data. Studio assembles the response before opening a draft. Token exhaustion and incomplete streams fail without applying a partial answer. Increasing the timeout alone cannot fix an output token limit. A gateway or runner may enforce a lower cap than the selected budget.

### Optional live regression

The standard test suite uses local fixtures. To exercise a trusted Ollama host, build the workspace, set TEMPLORA_OLLAMA_TEST_URL to its base URL in your shell and run `pnpm --filter @templora/web e2e ollama-live.pw`. Set TEMPLORA_OLLAMA_TEST_MODEL to select a model or omit it to use the first model returned by the server. Set TEMPLORA_OLLAMA_THINKING to off to disable thinking for the live test. Set TEMPLORA_OLLAMA_STREAM to 1 for streaming. This test sends Studio's generation and editor instructions and synthetic examples to the selected server. It uses an isolated browser profile, generates four drafts, requests a heading edit and checks the rendered mobile views. Do not include secrets in the URL.

### Request duration

For slower local models, open **AI providers → Ollama → Request timeout (minutes)**. Enter a whole number from 1 to 120 and choose Save connection. Existing connections default to 15 minutes. The same limit applies separately to model discovery, generator calls and Ask AI. The waiting indicator shows elapsed time. Cancel stops the client request. Your browser, network proxy or model server may have its own shorter timeout. Hosted provider limits are unchanged.

1. Open provider settings. For local Ollama start your own server with an installed model. The default base is http://localhost:11434. For remote Ollama or a compatible chat service use a trusted HTTPS base including the API prefix where required. OpenAI, Gemini and Anthropic have preset endpoints.
2. Enter a key in the key field if required. Test the connection, load available models or enter a supported model ID. Save the connection and optionally mark it as default. Only one configuration per provider type is stored. Remove a connection to discard it. Saved keys reopen in the same browser profile.
3. In the generator choose provider, model, category, theme and brand options. Describe the audience, content, tone, variable names and action, for example “Welcome a new customer by name, list two setup steps and add one dashboard button.” Review any external addresses. Generation creates a separate editable draft. Retry with a simpler brief if the model returns invalid JSON or unsupported blocks.
4. In the editor select a block or use whole-design scope in Ask AI. Inspect the proposal before applying. Reject leaves the draft alone. Undo and redo remain available. The assistant can edit text and styles, append supported blocks and suggest color or variable changes within scope. It cannot delete existing blocks or generate arbitrary HTML.

Requests go directly to the selected endpoint. Connection tests contact that endpoint. Generation sends the brief and brand details. Whole-design requests include content, links and sample values. Use synthetic data. Inspect image hosts before opening external content. Keys live in page memory, accessible to scripts running in the page. Use trusted builds and restricted personal credentials. Never put secrets in URLs, models, prompts, sample values or exported files. Avoid embedding shared service credentials in any client.

If discovery fails, check server availability, key permissions and allowed browser origins. See [Ollama model discovery](https://docs.ollama.com/api/tags). A provider may block browser requests or omit model listing. A successful list does not prove chat support. Check the model ID, structured output support and response size (1 MiB limit). Use Cancel to stop waiting. Remote services may continue processing requests.

## Portable projects and collections

Choose Export → Editable project for a version 1 `.templora.json` file. This contains the design, variable examples, theme, component snapshots and referenced local images. Import JSON validates the envelope, migrates supported legacy templates and adds a new draft. An identical theme can be reused. Conflicting themes receive fresh IDs. Live component links, provider settings and history stay local. Keep the original file when a version is unsupported. Replace missing assets before exporting. Each local image is limited to 5 MiB and each project or collection file to 16 MiB.

In My templates use favorites, search, filters and Organize to set custom categories or group drafts. Export up to 100 projects in a collection and import them together. Template actions shows up to 20 previous saves. Restore returns a detached design through editor history. Back up shared themes separately before changing them.

## Review and export

Use Check design to review structural errors, variable references, images, button links, text size and contrast. These are local checks. Remote URLs can be correctly formatted and still fail. Replace local images with publicly accessible HTTPS sources for delivery. Check the actual received email in target clients.

- Template JSON retains dynamic variables. Supply its matching theme and actual values to the SDK. Rendered HTML and plain text contain current preview values.
- Copy HTML source produces markup. Copy formatted content requests HTML and text clipboard flavors in supported secure contexts. Paste behavior varies across Gmail and Outlook. Use the standalone HTML download when markup fidelity matters.
- Download the Node.js example beside the matching editable project. Keep the filenames unchanged. Run the .mjs file with the matching local @arunraj.today/templora-core build and Nodemailer installed. It builds offline MIME. Use buildEmail(data) with real values or registerPreview(app) for an Express preview.
- Download the Python example beside the matching HTML and text downloads. Run the .py file with Python 3 to create a local .eml. The optional Flask and Django preview functions require those frameworks. SMTP delivery requires explicit configuration and a separate call. Keep credentials outside the project.

## Send a test from Studio

Use the local Node server from `pnpm dev` or `pnpm --filter @templora/web preview` after a build. Open the localhost or 127.0.0.1 URL it prints. The bundled static site and packaged desktop app do not run the SMTP endpoint.

1. Open **Test email** in the sidebar. Enter a sender you control and one authorized recipient. The same settings are available from a template preview or the editor.
2. For Gmail enter your Gmail address as From. Use a [Google app password](https://support.google.com/accounts/answer/185833) with 2-Step Verification if your account supports it. Keep your regular sign-in password out of Studio. Some accounts require OAuth, which this form does not implement.
3. For another provider choose **Custom SMTP** and enter the host, encryption mode, port, login and SMTP password. The login defaults to From. Choose TLS on connect for port 465 or STARTTLS for 587, or use your provider's supported port. See [Nodemailer SMTP](https://nodemailer.com/smtp). For an offline test choose Local inbox and run a loopback-only capture service separately.
4. **Verify connection** checks connectivity and authentication without submitting a message. Your server can still reject a particular sender or recipient during submission.
5. Open a template preview or an edited draft. Check the sample data and replace local images with public HTTPS links. Choose **Test email → Review test**. Check the destination, sender, subject and plain text, then choose **Send test email** once. Studio sends a single multipart message with a [Test] subject prefix. Server acceptance does not confirm inbox delivery. Check the inbox before retrying a timeout.

Choose **Save mail settings** to remember the current profile, including From, To and the app password. Unsaved changes expire on reload. **Clear** forgets the active saved mail profile. Requests carry credentials to the local Node process, which uses Nodemailer with TLS and certificate verification for remote servers. Only local capture accepts plaintext without credentials. Keep the app local, use a trusted device, and avoid sharing browser network traces. Mail passwords stay out of template exports and AI prompts. The local endpoint allows one request at a time and up to 12 attempts per minute.

## Windows development preview

The native build remains unverified. Install Rust stable MSVC with Cargo, Visual Studio C++ build tools, a Windows SDK and WebView2. After workspace setup run `pnpm desktop:dev` or `pnpm desktop:build` for an NSIS build. See [Tauri Windows distribution](https://v2.tauri.app/distribute/windows-installer/) and [capabilities](https://v2.tauri.app/security/capabilities/).

Imports use a file picker. The native save command remembers a chosen project destination for the session. Save as selects another destination. Keep the .templora.json suffix. Test installation, offline editing, import, save, cancellation, restart, connection settings and uninstall on a clean Windows VM before release. No installer is distributed.




## Settings storage

The localhost Node service writes an encrypted JSON file under `~/.templora/settings/` on the first save. The filename identifies the browser profile and origin. Appearance, default theme ID, AI configuration, tokens and the saved SMTP profile share this store. Designs, themes, history, components and assets stay in the existing browser workspace. Export editable projects to move them.

Open **Settings → Storage location** to change stores. Use **MongoDB** and enter a loopback URL such as `mongodb://127.0.0.1:27017/templora` or the Atlas `mongodb+srv://` URL for a cluster under mongodb.net. Percent-encode credentials. Allow your local server to access Atlas and grant read/write access to the chosen database. **Test database** reads from the collection. **Save storage** copies current settings and switches after the write succeeds. The default database is `templora` and collection is `studio_settings`. Switching leaves the old encrypted copy in place. Remove old backups separately when retiring credentials.

Studio stores a non-exportable AES-GCM key, the encrypted database URL and an encrypted recovery copy in IndexedDB. Plain configuration such as provider names and endpoints is also cached for the UI. The local Node process receives the database URL when connecting. A browser profile with access to the running app can use saved credentials. This is single-device persistence. Clearing site data destroys access to the key, even when using Atlas. Keep your own credentials in a password manager. Use the same browser profile, host and port. An unavailable database triggers a warning and cached settings. Restore connectivity or switch to JSON before saving again.

Desktop and static deployments without the Node service use browser storage for preferences and saved AI connections. SMTP testing and MongoDB require the localhost service.

## Design variations and editing

Choose a variation in Templates to preview the current page in a new style. Open a design and use **Design variations** to restyle the draft in one undoable step. Ledger and Blueprint pair compatible neighboring blocks without rearranging existing sections. Select a block for alignment, bold, theme swatches, style copying and applying styles across matching blocks. **Ask AI** accepts a block or whole-design scope. Simple commands such as “Center headings” and “Right align buttons” run locally. Preview the change before applying it.
