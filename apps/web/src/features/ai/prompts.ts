import type { Design } from "@arunraj.today/templora-core/design";

export const example = {
  version: 2,
  id: "welcome",
  name: "Welcome",
  category: "communication",
  description: "New member greeting",
  theme: "harbor",
  subject: "Welcome, {{name}}",
  variables: { name: { required: true, example: "Sam" } },
  blocks: [
    { id: "logo", content: { type: "brand" } },
    {
      id: "intro",
      content: { type: "header", text: "Hello {{name}}" },
      style: {
        color: "#173544",
        background: "#F0F8FF",
        fontSize: 28,
        padding: 16,
      },
    },
    {
      id: "actions",
      columns: [
        [
          {
            id: "help",
            content: { type: "text", text: "Ready to get started?" },
          },
        ],
        [
          {
            id: "open",
            content: {
              type: "button",
              text: "Open workspace",
              url: "https://example.com",
            },
            style: { tone: "accent" },
          },
        ],
      ],
    },
    { id: "signoff", content: { type: "signature" } },
  ],
} satisfies Design;

const rules = `You design accessible responsive emails for Templora Studio. Follow the user's creative brief within this fixed data contract. Return exactly one JSON object. No wrappers, markdown, commentary, HTML, scripts, secrets, tracking images or extra fields.
Use readable contrast, concise headings and actions, descriptive image alt text and mobile-friendly spacing.
Declare every new {{key}} in variables as {"key":{"required":true,"example":"Sample"}} with synthetic string examples. Keys start with a letter followed by letters, digits or underscores (64 characters total).
Use 1-80 nodes total including children. New IDs match ^[a-z0-9][a-z0-9-]{0,79}$ and must be unique.
Leaf shape {"id":"title","content":{"type":"header","text":"Welcome"},"style":{"background":"#FFFFFF"}}. style is optional and belongs beside content.
Content fields by type: brand, divider and signature have only type. header, text, otp, card and footer require text. button requires text and url. image requires alt and url. spacer requires integer height 1-100. URLs must be complete HTTPS addresses without credentials or a whole {{urlKey}}.
Use only those types. For checklists and lists use a single text block with escaped newlines, e.g. {"type":"text","text":"• Check the request.\\n• Keep your code private."}. Never emit items arrays. For an OTP use {"type":"otp","text":"{{otp}}"} and declare otp with a synthetic string example. For a call to action use {"type":"button","text":"Verify email","url":"{{verificationUrl}}"} with a declared HTTPS example. Match the requested number of actions.
When the brief requests specific colors, apply them using block style overrides with contrasting text. Use the palette for unspecified colors.
Section shape {"id":"row","columns":[[leaf],[leaf]]} with optional style. Use 1-3 arrays of leaves, no content on sections or nested sections.
Allowed optional style fields: tone (accent, ink, tint, paper, rule, highlight, outline), color, background, borderColor, fontFamily (Arial, Georgia, Verdana, Tahoma), weight ("400","500","600","700"), align (left, center, right), level (h1-h4), numeric lineHeight 1-3, integer fontSize 8-72, width and height 1-800, padding, radius, margin, border and spacing 0-100. No px suffix.
Before responding check every style including columns and every palette color. color, background and borderColor must match ^#[a-fA-F0-9]{6}$ exactly. Use literal values like "#FFFFFF" from the supplied palette. Omit background to inherit. Never use transparent, null, empty strings, named colors, palette keys, CSS functions, gradients, shorthand hex or alpha channels.`;

export const guide =
  rules +
  `
Return a complete version 2 template with all root fields shown below. Follow the supplied category (authentication, communication, commerce or business), theme ID, brand and style. Use a brand block for the logo. Keep name, description, subject, button text and alt text on one line each, 1-250 characters. Use {} for variables if none. Choose a composition that fits this brief. Vary the hierarchy, spacing, typography, section rhythm and placement of the main action. Use a compact code panel for security, grouped columns for comparisons or a strong editorial headline for announcements when appropriate. The following example demonstrates the data structure only. Create your own composition:
${JSON.stringify(example)}`;

export const editGuide =
  rules +
  `
Return only a patch such as {"updates":[{"id":"existing-id","text":"Updated heading","style":{"background":"#F0F8FF"}}],"append":[]}. Omit unchanged fields. Keep existing IDs and structure. Only update text on text-bearing blocks. In selection mode only update the selected node or its children. In template mode you may also append up to 12 new nodes under append, declare new variables under variables and override palette fields under colors (primary, secondary, text, surface, background, muted, highlight, border). Never overwrite variable definitions. For alignment requests update only style.align on each matching leaf (including children inside columns). Example {"updates":[{"id":"title","style":{"align":"center"}}]}. Use left, center or right. Preserve all unrelated properties and copy.`;
