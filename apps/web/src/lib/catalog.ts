import { templates, templateTopics, artDirection } from "@arunraj.today/templora-templates";
import { themes } from "@arunraj.today/templora-themes";
import {
  upgradeTemplate,
  upgradeTheme,
  type Design as Template,
  type Palette as Theme,
  type Leaf,
} from "@arunraj.today/templora-core/design";
export const builtins = templates.map((v) => upgradeTemplate(v));
export const topicFor = (id: string) => templateTopics[id] ?? "Essentials";
const index = new Map(
  builtins.map((t) => [
    t,
    [
      topicFor(t.id),
      t.theme,
      artDirection[t.id]?.[0],
      t.blocks
        .flatMap((b) => ("columns" in b ? b.columns.flat() : [b]))
        .map((b) =>
          "content" in b && "text" in b.content ? b.content.text : "",
        )
        .join(" "),
    ]
      .join(" ")
      .toLowerCase(),
  ]),
);
export const presets = themes.map((v) => upgradeTheme(v));
export const categories = {
  authentication: "Authentication",
  communication: "Communication",
  commerce: "E-commerce",
  business: "Business",
};
export const uid = () => crypto.randomUUID();
export type Block = Leaf["content"];
export type Draft = {
  favorite?: boolean;
  collection?: string;
  customCategory?: string;
  id: string;
  doc: Template;
  original?: string;
  created: number;
  updated: number;
  revision: number;
  used: number;
  links?: Record<string, string>;
  images?: Record<string, string>;
};
export type Palette = Theme;
export const blank = (): Template => ({
  version: 2,
  id: uid(),
  name: "Untitled email",
  category: "communication",
  description: "Custom email",
  subject: "New email",
  theme: "harbor",
  variables: {},
  blocks: [{ id: uid(), content: { type: "header", text: "Your heading" } }],
});
export function search(list: Template[], query: string, category: string) {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/[\s-]+/);
  return list.filter(
    (t) =>
      (!category || t.category === category) &&
      (!query ||
        terms.every((term) =>
          [
            t.name,
            t.id,
            t.subject,
            t.description,
            categories[t.category],
            index.get(t),
          ]
            .join(" ")
            .toLowerCase()
            .includes(term),
        )),
  );
}
