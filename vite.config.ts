import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  optimizeDeps: {
    include: [
      "@stellar/stellar-sdk",
      "@creit.tech/stellar-wallets-kit/sdk",
      "@creit.tech/stellar-wallets-kit/modules/utils"
    ]
  },
  plugins: [reactRouter(), tsconfigPaths(), cloudflare({
    viteEnvironment: {
      name: "ssr"
    }
  })]
});
