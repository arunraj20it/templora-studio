import { collections } from "./scenarios.js";
import { artDirection } from "./art-direction.js";
export { artDirection, type Composition } from "./art-direction.js";
const brand = { type: "brand" },
  divider = { type: "divider" },
  signature = { type: "signature" };
const heading = (text: string) => ({ type: "header", text });
const paragraph = (text: string) => ({ type: "text", text });
const button = (text: string, key: string) => ({
  type: "button",
  text,
  url: "{{" + key + "}}",
});
const card = (text: string) => ({ type: "card", text });
const name = { required: false, default: "there", example: "Arun" };
const required = (example: string) => ({ required: true, example });
const code = { type: "otp", text: "{{otp}}" };
const otp = {
  name,
  otp: required("482913"),
  expiresIn: { required: false, default: "5 minutes" },
};
const welcome = { name, dashboardUrl: required("https://example.com/home") };
const reset = {
  name,
  resetUrl: required("https://example.com/reset"),
  expiresIn: { required: false, default: "30 minutes" },
};
const security = paragraph(
  "Never share this code. If you didn’t request it, you can ignore this email.",
);
const resetNote = paragraph(
  "If you didn’t request a reset, your password will stay the same.",
);
type Variables = Record<
  string,
  { required: boolean; example?: string; default?: string }
>;
type MailBlock = { type: string; text?: string; url?: string };
function design(
  id: string,
  name: string,
  category: string,
  theme: string,
  subject: string,
  description: string,
  variables: Variables,
  blocks: MailBlock[],
) {
  return {
    version: 1,
    id,
    name,
    category,
    theme: artDirection[id]?.[1] ?? theme,
    subject,
    description,
    variables,
    blocks: [brand, ...blocks, divider, signature] as MailBlock[],
  };
}
// Keep browsing metadata separate from the strict, portable v1 document.
export const templateTopics: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(
    collections.flatMap(({ topic, items }) => items.map(([id]) => [id, topic])),
  ),
);
const scenarios = collections.flatMap(({ category, topic, layout, items }) =>
  items.map(([id, title, body, details, action]) => {
    const variables: Variables = {
      name,
      actionUrl: required("https://example.com/" + id),
    };
    const detail = card(
      details.replace(
        /\{(\w+)=([^{}]+)\}/g,
        (_, key: string, example: string) => {
          variables[key] = required(example);
          return "{{" + key + "}}";
        },
      ),
    );
    const intro = paragraph("Hi {{name}},");
    const copy = paragraph(body);
    const cta = button(action, "actionUrl");
    const headline = heading(title);
    const blocks: MailBlock[] = {
      alert: [headline, detail, intro, copy, cta],
      summary: [intro, headline, copy, divider, detail, cta],
      guide: [headline, intro, copy, detail, divider, cta],
      feature: [headline, intro, copy, divider, detail, cta],
      notice: [headline, intro, copy, detail, cta],
    }[layout];
    if (
      (layout === "feature" && category === "commerce") ||
      (topic === "Newsletters and marketing" && id !== "unsubscribe-confirmed")
    ) {
      variables.preferencesUrl = required("https://example.com/preferences");
      blocks.push(
        divider,
        button("Manage email preferences", "preferencesUrl"),
      );
    }
    const theme = {
      alert: "ink",
      summary: "harbor",
      feature: "grove",
      guide: "grove",
      notice: "harbor",
    }[layout];
    return design(id, title, category, theme, title, body, variables, blocks);
  }),
);
export const templates = [
  design(
    "otp-verification",
    "Sign-in code",
    "authentication",
    "harbor",
    "Your sign-in code",
    "Personal greeting with a prominent verification code.",
    otp,
    [
      heading("Verify your sign-in"),
      paragraph("Hi {{name}}, enter this code to finish signing in."),
      code,
      paragraph("This code expires in {{expiresIn}}."),
      security,
    ],
  ),
  design(
    "otp-compact",
    "Quick access",
    "authentication",
    "ink",
    "Your one-time code",
    "Code-first layout for returning users.",
    otp,
    [
      divider,
      code,
      heading("One-time access"),
      paragraph("Use this code within {{expiresIn}} to continue."),
      security,
    ],
  ),
  design(
    "welcome",
    "First steps",
    "communication",
    "grove",
    "Welcome, {{name}}",
    "Onboarding with a short setup checklist.",
    welcome,
    [
      heading("Welcome, {{name}}."),
      paragraph(
        "Your workspace is ready. Start with a project and invite someone to build it with you.",
      ),
      card(
        "01   Name your project\n02   Add your first task\n03   Invite a teammate",
      ),
      button("Open my workspace", "dashboardUrl"),
    ],
  ),
  design(
    "welcome-note",
    "Personal welcome",
    "communication",
    "ink",
    "You’re all set",
    "A concise letter from the team.",
    welcome,
    [
      divider,
      heading("You’re in."),
      paragraph(
        "Hi {{name}},\n\nThanks for joining us. We saved a place for your first idea.",
      ),
      button("Start creating", "dashboardUrl"),
      paragraph("See you inside,\nThe workspace team"),
    ],
  ),
  design(
    "password-reset",
    "Reset password",
    "authentication",
    "harbor",
    "Reset your password",
    "Time-limited account recovery link.",
    reset,
    [
      heading("Choose a new password"),
      paragraph(
        "Hi {{name}}, we received a request to reset your password. This link expires in {{expiresIn}}.",
      ),
      button("Reset password", "resetUrl"),
      resetNote,
    ],
  ),
  design(
    "password-reset-secure",
    "Recovery notice",
    "authentication",
    "ink",
    "Password recovery request",
    "Security notice with a separate expiry panel.",
    reset,
    [
      divider,
      heading("Account recovery"),
      card("Link valid for {{expiresIn}}"),
      paragraph("Continue to set a new password for your account."),
      button("Continue securely", "resetUrl"),
      resetNote,
    ],
  ),
  design(
    "account-verification",
    "Confirm email",
    "authentication",
    "grove",
    "Confirm your email address",
    "One-click email confirmation.",
    { name, verifyUrl: required("https://example.com/verify") },
    [
      heading("One last step"),
      paragraph(
        "Hi {{name}}, confirm your email address to activate your account.",
      ),
      button("Confirm email", "verifyUrl"),
      paragraph("If you didn’t create this account, ignore this email."),
    ],
  ),
  design(
    "order-confirmation",
    "Order receipt",
    "commerce",
    "grove",
    "Order {{orderId}} confirmed",
    "Receipt with an order summary and status link.",
    {
      name,
      orderId: required("GR-1042"),
      total: required("$84.00"),
      orderUrl: required("https://example.com/orders/1042"),
    },
    [
      heading("Thank you, {{name}}."),
      paragraph("Your order is confirmed. We’ll let you know when it ships."),
      card("Order   #{{orderId}}\nTotal paid   {{total}}"),
      button("View order", "orderUrl"),
    ],
  ),
  design(
    "login-verification",
    "Login verification",
    "authentication",
    "ink",
    "Login verification",
    "Login verification for secure sign-in.",
    {
      device: required("Chrome on Windows"),
      verifyUrl: required("https://example.com/login-verification"),
    },
    [
      heading("Was this you?"),
      paragraph(
        "New login from {{device}}. If this was you, confirm the sign-in below.",
      ),
      button("Confirm login", "verifyUrl"),
    ],
  ),
  design(
    "magic-link",
    "Magic link",
    "authentication",
    "grove",
    "Magic link",
    "Magic link for secure sign-in.",
    {
      expiresIn: otp.expiresIn,
      loginUrl: required("https://example.com/magic-link"),
    },
    [
      heading("Sign in with one click"),
      paragraph("This link works once and expires in {{expiresIn}}."),
      button("Sign in", "loginUrl"),
    ],
  ),
  design(
    "two-factor",
    "Two-factor authentication",
    "authentication",
    "harbor",
    "Two-factor authentication",
    "Two-factor authentication for secure sign-in.",
    otp,
    [
      heading("Finish signing in"),
      paragraph("Enter your second factor within {{expiresIn}}."),
      code,
      security,
    ],
  ),
  design(
    "account-activation",
    "Account activation",
    "communication",
    "ink",
    "Account activation",
    "Account activation for account updates.",
    { name, activationUrl: required("https://example.com/account-activation") },
    [
      heading("Almost there, {{name}}"),
      paragraph("Activate your account to finish setting up your workspace."),
      button("Activate account", "activationUrl"),
    ],
  ),
  design(
    "password-changed",
    "Password changed",
    "communication",
    "grove",
    "Password changed",
    "Password changed for account updates.",
    {
      time: required("Monday, 14:00 UTC"),
      helpUrl: required("https://example.com/password-changed"),
    },
    [
      heading("Password updated"),
      paragraph(
        "Changed at {{time}}. If this was unexpected, secure your account.",
      ),
      button("Get help", "helpUrl"),
    ],
  ),
  design(
    "profile-update",
    "Profile update",
    "communication",
    "harbor",
    "Profile update",
    "Profile update for account updates.",
    { name, field: required("Display name") },
    [
      heading("Profile saved"),
      paragraph("Hi {{name}}, your changes are now visible."),
      card("Updated field: {{field}}"),
    ],
  ),
  design(
    "account-notification",
    "Account notification",
    "communication",
    "ink",
    "Account notification",
    "Account notification for account updates.",
    { name, message: required("Could we schedule a demo?") },
    [heading("Hi {{name}}"), paragraph("{{message}}")],
  ),
  design(
    "payment-successful",
    "Payment successful",
    "commerce",
    "ink",
    "Payment successful",
    "Payment successful for customer orders.",
    { reference: required("PM-102"), amount: required("$84.00") },
    [
      heading("Payment received"),
      paragraph("Keep this reference for your records: {{reference}}"),
      card("{{amount}} paid"),
    ],
  ),
  design(
    "payment-failed",
    "Payment failed",
    "commerce",
    "grove",
    "Payment failed",
    "Payment failed for customer orders.",
    {
      amount: required("$84.00"),
      billingUrl: required("https://example.com/payment-failed"),
    },
    [
      heading("Payment unsuccessful"),
      paragraph("We could not process your payment of {{amount}}."),
      button("Review billing details", "billingUrl"),
    ],
  ),
  design(
    "invoice",
    "Invoice",
    "commerce",
    "harbor",
    "Invoice",
    "Invoice for customer orders.",
    {
      invoiceId: required("INV-207"),
      amount: required("$84.00"),
      dueDate: required("May 15"),
      invoiceUrl: required("https://example.com/invoice"),
    },
    [
      heading("Invoice {{invoiceId}}"),
      paragraph("Amount due: {{amount}}. Please pay by {{dueDate}}."),
      button("View invoice", "invoiceUrl"),
    ],
  ),
  design(
    "shipping-notification",
    "Shipping notification",
    "commerce",
    "ink",
    "Shipping notification",
    "Shipping notification for customer orders.",
    {
      trackingId: required("TRK-201"),
      trackingUrl: required("https://example.com/shipping-notification"),
    },
    [
      heading("On the way"),
      paragraph(
        "Your parcel is with the carrier. Tracking number: {{trackingId}}",
      ),
      button("Track shipment", "trackingUrl"),
    ],
  ),
  design(
    "refund-notification",
    "Refund notification",
    "commerce",
    "grove",
    "Refund notification",
    "Refund notification for customer orders.",
    { orderId: required("GR-128"), amount: required("$84.00") },
    [
      heading("Refund issued"),
      paragraph(
        "Order #{{orderId}} was refunded to the original payment method.",
      ),
      card("{{amount}} returned"),
    ],
  ),
  design(
    "meeting-invitation",
    "Meeting invitation",
    "business",
    "ink",
    "Meeting invitation",
    "Meeting invitation for business correspondence.",
    {
      meeting: required("Design review"),
      time: required("Monday, 14:00 UTC"),
      meetingUrl: required("https://example.com/meeting-invitation"),
    },
    [
      heading("{{meeting}}"),
      paragraph("Join the meeting at {{time}}."),
      button("Join meeting", "meetingUrl"),
    ],
  ),
  design(
    "appointment-reminder",
    "Appointment reminder",
    "business",
    "grove",
    "Appointment reminder",
    "Appointment reminder for business correspondence.",
    {
      name,
      time: required("Monday, 14:00 UTC"),
      location: required("Main office"),
    },
    [
      heading("See you soon"),
      paragraph("Hi {{name}}, here are your appointment details."),
      card("{{time}}\n{{location}}"),
    ],
  ),
  design(
    "support-ticket",
    "Support ticket",
    "business",
    "harbor",
    "Support ticket",
    "Support ticket for business correspondence.",
    {
      ticketId: required("SR-108"),
      message: required("Could we schedule a demo?"),
    },
    [
      heading("We received your request"),
      paragraph("Reply to this email to add information."),
      card("Ticket #{{ticketId}}\n{{message}}"),
    ],
  ),
  design(
    "contact-form",
    "Contact form notification",
    "business",
    "ink",
    "Contact form notification",
    "Contact form notification for business correspondence.",
    {
      name,
      email: required("arun@example.com"),
      message: required("Could we schedule a demo?"),
    },
    [
      heading("New inquiry"),
      paragraph("From {{name}} · {{email}}"),
      card("{{message}}"),
    ],
  ),
  ...scenarios,
];
const byId = new Map(templates.map((t) => [t.id, t]));
// Only the original flat content is eligible. Never rearrange a user's revised block list.
export function compositionFor(
  doc: Pick<
    (typeof templates)[number],
    "id" | "name" | "theme" | "subject" | "description" | "category" | "blocks"
  >,
) {
  const t = byId.get(doc.id);
  if (
    !t ||
    t.theme !== doc.theme ||
    t.name !== doc.name ||
    t.subject !== doc.subject ||
    t.category !== doc.category ||
    t.description !== doc.description ||
    t.blocks.length !== doc.blocks.length ||
    !t.blocks.every(
      (b, i) =>
        b.type === doc.blocks[i]?.type &&
        b.text === doc.blocks[i]?.text &&
        b.url === doc.blocks[i]?.url,
    )
  )
    return;
  return artDirection[doc.id]?.[0];
}
export function previewData(id: string) {
  const template = byId.get(id);
  if (!template) throw new Error("Unknown preview: " + id);
  return Object.fromEntries(
    Object.entries(template.variables).map(([k, v]) => [
      k,
      v.example ?? v.default ?? "",
    ]),
  ) as Record<string, string>;
}
