import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextCoreWebVitals,

  globalIgnores([
    // Next.js
    ".next/**",
    "next-env.d.ts",

    // Cloudflare Workers
    ".cloudflare/**",
    ".wrangler/**",

    // Vinext and Vite
    ".vinext/**",
    ".vite/**",
    "dist/**",

    // Build output
    "out/**",
    "build/**",

    // Test coverage
    "coverage/**",
  ]),
]);