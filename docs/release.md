# Release guide

The private root is never published. Five ESM packages start at 0.1.0. They contain compiled JavaScript, declarations, package metadata and individual READMEs and the MIT license. The [trusted publishing example](npm-trusted-publish.yml.example) is inactive. Configure each package with the verified repository and workflow only after approval. See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

## Current status

The public packages use the @arunraj.today scope. MRML 2.0.0 compiles MJML in Node.js and the browser. Review the [dependency migration](security-audit.md) and repeat the production audit before publishing.

Responsive HTML tests check media rules, tables, Outlook markup and text output. Version 0.1.0 was installed in an empty project from npm. The original four downloaded archives matched the local builds. The consumer rendered 234 templates, loaded 18 themes and created a multipart message using a buffered transport. Live Gmail, Apple Mail and Outlook rendering and remote SMTP delivery remain unverified.

## Procedure

1. Confirm publication rights and naming for @arunraj.today and verify release access to [arunraj20it/templora-studio](https://github.com/arunraj20it/templora-studio) before setting repository metadata. The source and included template designs use MIT. Review third-party redistribution rights. Authenticate to npm using your own account. Never save credentials in the workspace.
2. Update package versions together using semantic versioning. Use a patch for fixes and a minor for backwards-compatible additions. Document breaking changes and provide migration guidance. Update the lockfile with pnpm install.
3. Run pnpm packaging, pnpm smoke and pnpm release:dry. Inspect the archives and review pnpm audit --prod. A dry run cannot confirm registry ownership.
4. Only when intentionally releasing, run `pnpm release:npm`. This rebuilds, verifies, tests an isolated consumer and runs the production audit. High or critical findings stop it. It publishes the archives publicly to npm in order, starting with themes and templates, followed by core, nodemailer and the all-in-one SDK. Publication is non-atomic. If interrupted, check published versions before retrying any remaining archives.

Use `npm install @arunraj.today/templora` for the complete SDK. For a release of only one package, publish only its verified archive after the same checks. Never republish an existing version. Refresh the template directory with `pnpm catalog` and the comparison image with `pnpm brand:sdk` after building.
