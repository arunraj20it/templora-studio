# Public launch checklist

## GitHub About

**Description**

Open-source drag-and-drop email builder and TypeScript SDK for Node.js. Customize 234 responsive email templates, render MJML to HTML and plain text, and test with Nodemailer or Gmail.

**Topics**

`email-builder` `email-editor` `email-templates` `transactional-email` `responsive-email` `html-email` `html-emails` `mjml` `nodemailer` `smtp` `typescript` `nodejs` `react` `drag-and-drop` `local-first` `ollama` `email-design` `email-testing`

Use the [1280 × 640 social preview](brand/social.png) in the repository social preview setting and the [square mark](brand/templora.png) for an organization avatar if appropriate. The editable source is [templora.svg](../apps/web/public/templora.svg). Run `pnpm brand` after a build with Playwright Chromium installed to refresh screenshots and the social card. Set TEMPLORA_BROWSER_PATH for a custom Chromium executable.

## Public template guide

1. Run `pnpm build` and `pnpm site:build`. Open `artifacts/site/index.html` to review the guide. Local previews opt out of indexing.
2. Review screenshots, public assets, commit history, repository permissions and [release blockers](release.md). Keep local configuration, test output and credentials private.
3. Once the repository and public release are approved, choose GitHub Actions as the Pages source. Run **Publish template guide** on the default branch. This is a manual deployment. Only the static guide in `artifacts/site` is uploaded. The editor, SMTP endpoint, database settings and drafts are excluded.
4. Add the resulting Pages URL to the repository About section. Verify the sitemap at `sitemap.xml` under that URL, then submit it in a verified search console property. On a project subpath, crawler rules at the host root take precedence.
5. For a custom deployment set TEMPLORA_SITE_URL to the full public HTTPS base including any subpath, and GITHUB_REPOSITORY to the verified owner/repository before building. Rebuild after domain changes.

## Developer announcement

> I built Templora Studio for developers who want to design transactional emails visually and render them in Node.js. Start with a verification code, receipt or onboarding email, edit it locally, then use the same template ID in TypeScript. The editor runs without an account. The code and 234 included templates are MIT licensed.
>
> Which email client or workflow should we test next? Reproducible rendering reports and new template contributions are welcome.

Link to the repository and the most relevant guide page when posting. Use [contributing instructions](../CONTRIBUTING.md) for code changes and the [security policy](../SECURITY.md) for private reports. Confirm npm scope ownership before adding package install badges or announcing registry availability.
