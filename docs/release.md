# Release guide

The private root is never published. Four ESM packages start at 0.1.0. They contain compiled JavaScript, declarations, package metadata and individual READMEs and the MIT license. The [trusted publishing example](npm-trusted-publish.yml.example) is inactive. Configure each package with the verified repository and workflow only after approval. See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

## Current status

The production audit reported three high and ten moderate advisories in transitive dependencies of MJML 5.4.1. Inspect `pnpm audit --prod` and [the dependency review](security-audit.md). High findings involve parse5 and domutils. A separate htmlnano peer warning concerns cssnano 7 versus 8. Minification is disabled. Avoid forcing incompatible major upgrades through overrides. Update affected dependencies and rerun tests before release.

Responsive HTML tests check media rules, tables, Outlook markup and text output. Actual Gmail, Apple Mail and Outlook inbox rendering, real SMTP delivery, npm organization permissions and public registry installation remain unverified.

## Procedure

1. Confirm publication rights and naming for @templora and verify release access to [arunraj20it/templora-studio](https://github.com/arunraj20it/templora-studio) before setting repository metadata. The source and included template designs use MIT. Review third-party redistribution rights. Authenticate to npm using your own account. Never save credentials in the workspace.
2. Update package versions together using semantic versioning. Use a patch for fixes and a minor for backwards-compatible additions. Document breaking changes and provide migration guidance. Update the lockfile with pnpm install.
3. Run pnpm packaging, pnpm smoke and pnpm release:dry. Inspect the archives and review pnpm audit --prod. A dry run cannot confirm registry ownership.
4. Only when intentionally releasing, run `pnpm release:npm`. This rebuilds, verifies, tests an isolated consumer and runs the production audit. High or critical findings stop it. It publishes the archives publicly to npm in order, starting with themes and templates, followed by core and nodemailer. Publication is non-atomic. If interrupted, check published versions before retrying any remaining archives.

After successful publication the basic install command is `npm install @templora/core @templora/nodemailer nodemailer@11`. Add @templora/templates and @templora/themes explicitly when importing their APIs directly.
