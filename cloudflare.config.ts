import { bindings } from "cf/config";
import type { CloudflareConfig } from "cf/config";

export default {
  worker: {
    "name": "solara",
    "compatibilityDate": "2026-12-17",
    "observability": {
      "enabled": true,
      "logs": {
        "enabled": true
      },
      "traces": {
        "enabled": true,
        "headSamplingRate": 0.05
      },
      "issues": {
        "enabled": true
      }
    },
    "entrypoint": "./workers/app.ts",
    "env": {
      SODAX_API_KEY: bindings.secret(),
      WALLETCONNECT_PROJECT_ID: bindings.text("ec52e6b3041be109846d6c528b0850e0")
    }
  }
} satisfies CloudflareConfig;
