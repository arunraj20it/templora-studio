# @arunraj.today/templora-themes

18 brand presets for Templora email templates. Node.js 22.13+ ESM. Use upgradeTheme from @arunraj.today/templora-core/design for editable v2 settings including the highlight color.

```js
import { themes } from "@arunraj.today/templora-themes";
const theme = structuredClone(themes.find((t) => t.id === "grove"));
theme.id = "my-brand";
theme.brand.companyName = "Example";
```

Use six-digit hex colors and HTTPS logo URLs. Validate with themeSchema from @arunraj.today/templora-core/schema. Save as my-brand.json in your themes directory.
