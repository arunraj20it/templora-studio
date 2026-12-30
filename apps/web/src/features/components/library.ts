import {
  Heading,
  Text,
  Type,
  Image,
  MousePointerClick,
  Minus,
  MoveVertical,
  Hexagon,
  Columns2,
  Columns3,
  Square,
  LayoutPanelTop,
  KeyRound,
  Mail,
  Lock,
  PartyPopper,
  ShoppingBag,
  Receipt,
  Wallet,
  Info,
  Shield,
  Share2,
  Contact,
  Link,
  Smartphone,
  Code,
  PanelBottom,
  PanelTop,
} from "lucide-react";
import { uid, type Block } from "../../lib/catalog";
import type { NodeBlock } from "@arunraj.today/templora-core/design";
function item(name: string, icon: typeof Text, content: Block | number) {
  return {
    name,
    icon,
    make: (): NodeBlock =>
      typeof content === "number"
        ? {
            id: uid(),
            columns: Array.from({ length: content }, () => [
              {
                id: uid(),
                content: { type: "text", text: "Add your content" },
              },
            ]),
          }
        : { id: uid(), content: structuredClone(content) },
  };
}
const text = (text: string): Block => ({ type: "text", text }),
  card = (text: string): Block => ({ type: "card", text }),
  button = (text: string, url = "https://example.com"): Block => ({
    type: "button",
    text,
    url,
  });
export const groups = {
  Basic: [
    item("Heading", Heading, { type: "header", text: "New heading" }),
    item("Paragraph", Text, text("Write your paragraph here.")),
    item("Text", Type, text("New text")),
    item("Image", Image, {
      type: "image",
      alt: "Describe your image",
      url: "",
    }),
    item("Button", MousePointerClick, button("Get started")),
    item("Divider", Minus, { type: "divider" }),
    item("Spacer", MoveVertical, { type: "spacer", height: 24 }),
    item("Logo", Hexagon, { type: "brand" }),
  ],
  Layout: [
    item("Single column", Square, 1),
    item("Two columns", Columns2, 2),
    item("Three columns", Columns3, 3),
    item("Container", Square, 1),
    item("Section", LayoutPanelTop, 1),
    item("Header", PanelTop, { type: "brand" }),
    item("Footer", PanelBottom, {
      type: "footer",
      text: "Questions? Contact our team.",
    }),
  ],
  Transactional: [
    item("OTP code", KeyRound, { type: "otp", text: "{{otp}}" }),
    item("Verification", Mail, button("Verify email", "{{verifyUrl}}")),
    item("Password reset", Lock, button("Reset password", "{{resetUrl}}")),
    item("Welcome banner", PartyPopper, {
      type: "header",
      text: "Welcome, {{name}}!",
    }),
    item(
      "Order details",
      ShoppingBag,
      card("Order #{{orderId}}\nTotal: {{amount}}"),
    ),
    item(
      "Invoice summary",
      Receipt,
      card("Invoice #{{invoiceId}}\nBalance: {{amount}}"),
    ),
    item("Payment status", Wallet, card("Payment {{status}}")),
    item("Information", Info, card("Important information")),
    item(
      "Security notice",
      Shield,
      text("If you didn’t request this, contact our security team."),
    ),
  ],
  Social: [
    item("Social links", Share2, { type: "footer", text: "Follow us" }),
    item("Contact details", Contact, {
      type: "footer",
      text: "Contact {{email}}",
    }),
    item("Website link", Link, button("Visit website")),
    item("App store links", Smartphone, {
      type: "footer",
      text: "Download our app",
    }),
  ],
  Custom: [
    item("Custom HTML", Code, { type: "html", text: "<strong>Hello</strong>" }),
  ],
};
export const entries = Object.values(groups).flat();
export function make(name: string) {
  const b = entries.find((e) => e.name === name)!.make();
  if (name === "Social links" || name === "App store links")
    b.links = (
      name === "Social links"
        ? ["LinkedIn", "Instagram"]
        : ["App Store", "Google Play"]
    ).map((label) => ({ label, url: "https://example.com" }));
  return b;
}
