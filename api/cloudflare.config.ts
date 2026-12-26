import { bindings } from "cf/config";
import type { CloudflareConfig } from "cf/config";

export default {
  worker: {
    name: "solara-api",
    compatibilityDate: "2026-12-17",
    entrypoint: "./src/index.ts",
    observability: { enabled: true, logs: { enabled: true } },
    env: {
      DB: bindings.d1({ name: "solara" }),
      WEB_ORIGINS: bindings.text("https://solara.xfajarr-web3.workers.dev,http://127.0.0.1:8765,http://localhost:8765"),
      WRITE_LIMIT: bindings.rateLimit({ namespace: "1003", simple: { limit: 20, period: 60 } })
    }
  }
} satisfies CloudflareConfig;
