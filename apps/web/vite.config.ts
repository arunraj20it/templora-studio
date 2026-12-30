import { settingsPlugin } from "./server/settings.ts";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { mailPlugin } from "./server/mail.ts";
export default defineConfig({
  plugins: [react(), tailwind(), mailPlugin(), settingsPlugin()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-runtime",
              test: /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
            },
            {
              name: "email-catalog",
              test: /[\\/]packages[\\/](?:templates|themes)[\\/]dist[\\/]/,
            },
          ],
        },
      },
    },
  },
  optimizeDeps: {
    exclude: ["mrml"],
    entries: ["index.html", "src/features/preview/worker.ts"],
    include: ["@arunraj.today/templora-core > sanitize-html"],
  },
  worker: { format: "es" },
});
