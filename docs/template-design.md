# Template design system

## Design plan and implementation

The goal is to let readers identify the important information at a glance. The catalog pairs 13 compositions with 18 palettes. Each of the 234 built-ins has a unique pairing. Layouts share patterns for recurring types of messages.

1. Preserve the ID, variables, links and meaningful copy for each scenario. Group the most important action or detail with its context.
2. Choose a structure for the content. Vary hierarchy, reading order, type scale, alignment, column count, frame width and the use of space.
3. Assign a coordinated primary color, dark ink, neutral text, pale background and contrasting highlight. Test text contrast and avoid relying on color alone.
4. Generate editable blocks and sections for the visual canvas and MJML compiler. Keep color relationships linked to the theme. Avoid remote font and image dependencies.
5. Check the gallery, selected design, mobile output and SDK render together. Validate all combinations with synthetic example values before packaging.

## Browse and customize

Open Templates and choose a topic or use All layouts. Search also recognizes palette names. Choose Use template to create a copy. Pick a theme in Properties to update linked colors. Select a block and use Theme colors to switch treatments. This resets local foreground, background and border color overrides. Use the color controls afterwards for exceptions. In Themes duplicate a preset to change the brand and highlight color.

| Layout | Design decision | Example |
| --- | --- | --- |
| Focus | Narrow centered panel with a prominent code or action | Sign-in code |
| Night | Dark field and high-contrast detail panel | Quick access |
| Postcard | Soft corners, centered serif headline and rounded action | First steps |
| Editorial | Serif masthead, fine rule and large headline | Welcome note |
| Outline | Minimal frame, short accent rule and outline button | Password reset |
| Masthead | Solid dark top band above a light reading area | Secure password reset |
| Ribbon | Two-part horizontal banner with stacked mobile fallback | Account verification |
| Ledger | Aligned brand and title, divider and itemized summary | Order confirmation |
| Dispatch | Right-aligned wordmark and bold inset title | Login verification |
| Poster | Oversized type on a bright highlight field | Magic link |
| Brief | Compact heading and paired summary and action when available | Invoice |
| Ticket | Highlighted brand strip and separate dark detail strip | Appointment reminder |
| Split | Side-by-side title and message flowing vertically on mobile | Meeting invitation |

## Engineering details

The [assignment table](../packages/templates/src/art-direction.ts) keeps pairings stable across catalog reordering. The source package exports flat v1 templates and artDirection. Use upgradeTemplate before editing a built-in to obtain its styled v2 document. The [composition builder](../packages/core/src/composition.ts) runs at upgrade time for matching catalog content. Changing the original ID or block content before upgrading can bypass the composition. Existing v2 drafts keep their stored blocks. Start a fresh copy to use the new art direction.

The compiler, gallery, editor and checks use resolveStyle from [design.ts](../packages/core/src/design.ts). A local color overrides the linked tone. Full editable project JSON carries the theme, highlight color and block style data. Use matching current SDK packages when importing new designs. Legacy JSON cannot encode arbitrary columns and local styling. The small gallery cards abbreviate longer messages. Open Preview for the full rendered HTML.

## Verification

Run pnpm packaging followed by pnpm --filter @templora/web e2e. The packaging step creates the HTML files used for mobile checks. The browser test covers all 234 files at 320 CSS pixels and saves one sample per layout in artifacts/mobile. Chrome layout and contrast checks do not cover every email client, user-provided value or automatic dark mode. Check actual inboxes before deploying a campaign.
