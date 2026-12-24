import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "onlywicked",
    compatibilityDate: "2026-12-23",
    assets: { notFoundHandling: "404-page" },
    cache: {
      enabled: true,
    },
  },
});
