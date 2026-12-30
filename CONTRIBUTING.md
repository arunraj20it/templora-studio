# Contributing

Use Node.js 24, pnpm 11.10.0 and a clean checkout. Run pnpm install --frozen-lockfile, pnpm build and pnpm dev. Use synthetic content. Never commit local drafts, credentials, screenshots with private data or provider responses.

Keep shared validation and rendering in packages/core. Preserve existing v1 and v2 examples. Add migration tests for format changes. Keep AI requests behind explicit user actions. No test should depend on a paid API or send mail.

Before a pull request run pnpm packaging, pnpm smoke, and pnpm --filter @templora/web e2e. The last command requires Chrome on Windows or Playwright Chromium. Include reproduction steps, tests, public API impact and a short accessibility review for UI changes. Follow the [code of conduct](CODE_OF_CONDUCT.md).
