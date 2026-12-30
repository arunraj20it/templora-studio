import sanitize from "sanitize-html";
import { dataSchema, url, type Data } from "./schema.js";
import {
  resolveStyle,
  type Design,
  type Palette,
  type Leaf,
  type Style,
} from "./design.js";
export type Compiler = (
  markup: string,
  options: {
    validationLevel: "strict";
    ignoreIncludes: true;
    fonts: Record<string, string>;
  },
) => Promise<{ html: string; errors: { formattedMessage: string }[] }>;
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const px = (n?: number) => (n === undefined ? undefined : n + "px");
function attrs(record: Record<string, string | undefined>) {
  return Object.entries(record)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => " " + k + '="' + escape(v!) + '"')
    .join("");
}
export function validatedRenderer(mjml: Compiler) {
  return async function renderTemplate(
    t: Design,
    style: Palette,
    data: Data = {},
  ) {
    const input = dataSchema.parse(data);
    const values = new Map<string, string>();
    for (const [key, rule] of Object.entries(t.variables)) {
      const value = String(input[key] ?? rule.default ?? "");
      if (rule.required && !value.trim())
        throw new Error(t.id + " missing required variable: " + key);
      values.set(key, value);
    }
    let remaining = 100000;
    function resolve(s: string, encode = false) {
      return s.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
        const value = values.get(key)!;
        remaining -= value.length;
        if (remaining < 0) throw new Error("Variable expansion limit exceeded");
        return encode ? escape(value) : value;
      });
    }
    const subject = resolve(t.subject);
    if (!subject.trim() || /[\r\n]/.test(subject) || subject.length > 250)
      throw new Error("Invalid subject");

    const a = style.colors,
      f = style.typography,
      l = style.layout;
    const plain: string[] = [];
    const border = (s: Style) =>
      s.border
        ? s.border + "px solid " + (s.borderColor ?? a.border)
        : undefined;
    function leaf(node: Leaf): string {
      const b = node.content,
        s = resolveStyle(node.style, style),
        value = "text" in b && b.type !== "html" ? resolve(b.text) : "";
      const otp = b.type === "otp",
        card = otp || b.type === "card",
        cta = b.type === "button",
        head = b.type === "header",
        foot = b.type === "footer" || b.type === "signature";
      const common = {
        padding: px(s.margin) ?? "10px 25px",
        align: s.align ?? (otp ? "center" : "left"),
      };
      const font = {
        "font-size": px(
          s.fontSize ??
            (head
              ? f.headingSize
              : otp
                ? 32
                : foot
                  ? 13
                  : b.type === "brand"
                    ? 20
                    : f.bodySize),
        ),
        "font-family":
          s.fontFamily ?? (otp ? "monospace" : f.fontFamily + ", sans-serif"),
        "font-weight":
          s.weight ??
          (head || card || cta || b.type === "brand" ? "700" : f.weight),
        "line-height":
          (s.lineHeight ?? (head ? 1.25 : f.lineHeight)) * 100 + "%",
        "letter-spacing": px(s.spacing ?? (otp ? 5 : undefined)),
        color:
          s.color ??
          (head || card
            ? a.secondary
            : cta
              ? style.button.color
              : foot
                ? a.muted
                : b.type === "brand"
                  ? a.primary
                  : a.text),
      };
      const box = {
        "background-color": s.background ?? (card ? a.background : undefined),
        "border-radius": px(s.radius ?? (card ? style.radius : undefined)),
        padding: px(s.padding ?? (card ? 20 : undefined)),
        border: border(s),
      };
      function label(raw: string, tag = "div", html = false) {
        if (!html) plain.push(raw);
        const css = Object.entries(box)
          .filter(([, v]) => v)
          .map(([k, v]) => k + ":" + v)
          .join(";");
        return (
          "<mj-text" +
          attrs({ ...common, ...font }) +
          "><" +
          tag +
          ' style="margin:0;font:inherit;color:inherit;overflow-wrap:anywhere;' +
          css +
          '">' +
          (html ? raw : escape(raw).replaceAll("\n", "<br/>")) +
          "</" +
          tag +
          "></mj-text>"
        );
      }
      function picture(src: string, alt: string, width: number) {
        plain.push(alt);
        return (
          "<mj-image" +
          attrs({
            ...common,
            src,
            alt,
            width: px(s.width ?? width),
            height: px(s.height),
            href: node.href,
            "border-radius": px(s.radius),
            border: border(s),
            "container-background-color": s.background,
            padding: px(s.padding) ?? common.padding,
          }) +
          " />"
        );
      }
      let result = "";
      switch (b.type) {
        case "brand":
          result = style.brand.logo
            ? picture(style.brand.logo, style.brand.companyName, 120)
            : label(style.brand.companyName);
          break;
        case "header":
          result = label(value, s.level ?? "h1");
          break;
        case "text":
          result = label(value, "p");
          break;
        case "footer":
          result = label(value);
          break;
        case "signature":
          result = label(
            [
              style.footer ?? style.brand.companyName,
              style.brand.contact,
              style.brand.website,
            ]
              .filter(Boolean)
              .join(" · "),
          );
          break;
        case "divider":
          result =
            "<mj-divider" +
            attrs({
              ...common,
              "border-color": s.color ?? a.border,
              "border-width": px(s.border ?? 1),
              width: px(s.width),
            }) +
            " />";
          break;
        case "spacer":
          result =
            "<mj-spacer" +
            attrs({
              height: px(b.height),
              "container-background-color": s.background,
              padding: px(s.margin ?? s.padding ?? 0),
            }) +
            " />";
          break;
        case "image":
          result = picture(url.parse(resolve(b.url)), resolve(b.alt), 480);
          break;
        case "button": {
          const href = url.parse(resolve(b.url));
          plain.push(value + ": " + href);
          result =
            "<mj-button" +
            attrs({
              ...common,
              ...font,
              href,
              "background-color":
                s.background ?? style.button.background ?? a.primary,
              "inner-padding":
                px(s.padding) ?? style.button.padding + "px 24px",
              "border-radius": px(s.radius ?? style.radius),
              width: px(s.width),
              height: px(s.height),
              border: border(s),
            }) +
            ">" +
            escape(value) +
            "</mj-button>";
          break;
        }
        case "otp":
        case "card":
          result = label(value);
          break;
        case "html": {
          const clean = sanitize(resolve(b.text, true), {
            allowedTags: [
              "strong",
              "em",
              "p",
              "br",
              "ul",
              "ol",
              "li",
              "b",
              "i",
            ],
            allowedAttributes: {},
          });
          plain.push(
            sanitize(clean.replace(/<br *\/?>|<\/p>|<\/li>/g, "\n"), {
              allowedTags: [],
              allowedAttributes: {},
            })
              .replaceAll("&lt;", "<")
              .replaceAll("&gt;", ">")
              .replaceAll("&amp;", "&")
              .trim(),
          );
          result = label(clean, "div", true);
        }
      }
      if (node.expiry) result += label(resolve(node.expiry));
      if (node.links?.length)
        result +=
          "<mj-text>" +
          node.links
            .map((link) => {
              plain.push(link.label + ": " + link.url);
              return (
                '<a href="' +
                escape(link.url) +
                '" style="color:' +
                a.primary +
                '">' +
                escape(link.label) +
                "</a>"
              );
            })
            .join(" &nbsp; ") +
          "</mj-text>";
      return result;
    }
    let body = "",
      pending = "";
    function wrap(content: string, s: Style = {}) {
      return (
        "<mj-section" +
        attrs({
          "background-color": s.background ?? a.surface,
          "border-radius": px(s.radius ?? style.radius),
          padding: px(s.padding) ?? l.spacing + "px " + l.padding + "px",
          border: border(s),
          "text-align": s.align,
        }) +
        ">" +
        content +
        "</mj-section>"
      );
    }
    function flush() {
      if (pending) {
        body += wrap("<mj-column>" + pending + "</mj-column>");
        pending = "";
      }
    }
    for (const block of t.blocks) {
      if ("content" in block) {
        pending += leaf(block);
        continue;
      }
      flush();
      body +=
        (block.style?.margin
          ? '<mj-section padding="' +
            block.style.margin +
            'px 0"><mj-column/></mj-section>'
          : "") +
        wrap(
          block.columns
            .map(
              (col) =>
                "<mj-column" +
                attrs({
                  width: block.style?.width
                    ? px(Math.floor(block.style.width / block.columns.length))
                    : undefined,
                }) +
                ">" +
                col.map(leaf).join("") +
                "</mj-column>",
            )
            .join(""),
          resolveStyle(block.style, style),
        );
    }
    flush();
    const markup =
      "<mjml><mj-head><mj-title>" +
      escape(subject) +
      '</mj-title><mj-attributes><mj-all font-family="' +
      f.fontFamily +
      ', sans-serif" /><mj-text color="' +
      a.text +
      '" font-size="' +
      f.bodySize +
      'px" line-height="' +
      f.lineHeight * 100 +
      '%" /></mj-attributes></mj-head><mj-body width="' +
      (t.width ?? l.width) +
      'px" background-color="' +
      a.background +
      '">' +
      body +
      "</mj-body></mjml>";
    const { html, errors } = await mjml(markup, {
      validationLevel: "strict",
      ignoreIncludes: true,
      fonts: {},
    });
    if (errors.length)
      throw new Error(errors.map((e) => e.formattedMessage).join("\n"));
    return { subject, html, text: plain.filter(Boolean).join("\n\n") };
  };
}
