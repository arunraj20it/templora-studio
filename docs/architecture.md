# Architecture and implementation plan

## Delivered

1. Strict TypeScript workspace. The schema entry point uses Zod alone. Templates contain version, id, name, category, description, subject, theme, variables and ordered blocks. Supported blocks are brand, header, text, button, image, card, otp, spacer, divider, html, footer and signature. See [the schema](../packages/core/src/schema.ts).
2. Built-in data packages have no runtime dependencies. Core indexes validated copies by ID once. Each render resolves local overrides, checks variables, encodes interpolated content, validates complete link targets, and generates both HTML and text from the same blocks. MRML compiles the generated MJML with includes disabled. The Node SDK and web worker use the same compiler configuration. Custom markup allows a small formatting subset with no attributes. Rendered personal data is never cached by the SDK.
3. The transport adapter delegates rendering to core and returns the original transport result. Tests exercise mocked success and failure, and real local MIME serialization. Examples use Node, Express and JSON. No account or database is required.

## Boundaries

Use trusted configuration directories. Local templates and themes must be regular JSON files no larger than 256 KiB, named after their IDs. The loader checks canonical paths and embedded IDs. Do not use writable upload folders as trusted configuration. Preview data is separate from production defaults. Use double-brace identifiers only. Conditional expressions and arbitrary code are unsupported.

Treat version 1 as a stable interchange format. Version 2 uses explicit upgrade functions. Reject unknown versions. Keep original documents available until migration and rendering succeed.


## Phase 4

The private React workspace, browser worker, IndexedDB persistence, shared components, theme manager and template transfers are implemented. See the [designer guide](designer.md) for the boundaries, migration process and verification steps. Provider adapters in apps/web/src/features/ai isolate model discovery and generation from the renderer. The generator validates new documents with core. The assistant validates a limited set of proposed edits before applying them through editor history. The project service wraps existing documents and themes in a versioned file and imports into IndexedDB in a transaction. A desktop bridge detects the Tauri runtime and delegates native saves. Cloud synchronization, accounts, marketplace and collaboration remain outside this phase.
