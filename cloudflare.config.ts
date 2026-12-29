import { bindings, defineConfig } from "cf/config";

const LOCAL_API = "http://127.0.0.1:8790";
const LIVE_API = "https://solara-api.xfajarr-web3.workers.dev";

export default defineConfig(({ mode }) => ({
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
      HORIZON_RPC_URL: bindings.secret(),
      RPC_URL: bindings.secret(),
      QUOTE_LIMIT: bindings.rateLimit({ namespace: "1001", simple: { limit: 40, period: 60 } }),
      STOCK_LIMIT: bindings.rateLimit({ namespace: "1002", simple: { limit: 60, period: 60 } }),
      RELAY_LIMIT: bindings.rateLimit({ namespace: "1004", simple: { limit: 300, period: 60 } }),
      WALLETCONNECT_PROJECT_ID: bindings.text("ec52e6b3041be109846d6c528b0850e0"),
      API_ORIGIN: bindings.text(mode === "development" ? LOCAL_API : LIVE_API)
    }
  }
}));
