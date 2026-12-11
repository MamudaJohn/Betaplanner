import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersResponseStoreSelfContainedConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersResponseStoreSelfContainedConfig({
  worker: "betaplanner",
  bucket: "betaplanner-response-store-cache-bodies",
});


export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "betaplanner",
    domains: [
      "admin.beplannerltd.com",
      "beplannerltd.com",
      "www.beplannerltd.com",
    ],
    workersDev: false,
    previewUrls: false,
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-08",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ...cache.env,
      AUTH_SECRET: bindings.secret(),
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        name: "betaplanner",
        id: "4492ace5-ae70-4c3c-aa59-9d7f2ef2b06c",
      }),
      MEDIA: bindings.r2({
        name: "betaplanner-media",
      }),
    },
  }),
})