import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "arman-work",
    compatibilityDate: "2026-12-23",
    assets: { notFoundHandling: "404-page" },
  },
});
