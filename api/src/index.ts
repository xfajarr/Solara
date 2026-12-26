import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./env.ts";
import { prove } from "./lib/chain.ts";
import { forget, record, waiting } from "./lib/store.ts";
import { activity } from "./routes/activity.ts";
import { statsRoute } from "./routes/stats.ts";

const app = new Hono<AppEnv>();

app.use("*", cors({ origin: (origin, c) => (c.env.WEB_ORIGINS.split(",").includes(origin) ? origin : null), allowMethods: ["GET", "POST"], maxAge: 86400 }));
app.get("/", (c) => c.json({ name: "solara-api", ok: true }));
app.route("/v1/activity", activity);
app.route("/v1/stats", statsRoute);
app.notFound((c) => c.json({ error: "Not found." }, 404));
app.onError((error, c) => {
  console.error(error);
  return c.json({ error: "Something went wrong." }, 500);
});

const GIVE_UP_AFTER_SECONDS = 20 * 60;
const BATCH = 40;

async function followUp(env: AppEnv["Bindings"]): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  for (const { network, hash, first_seen } of await waiting(env.DB, BATCH)) {
    const proof = await prove(network, hash).catch(() => "missing" as const);
    if (proof === "unknown" || (proof === "missing" && now - first_seen > GIVE_UP_AFTER_SECONDS)) await forget(env.DB, network, hash);
    else if (proof !== "missing") await record(env.DB, network, hash, proof, now);
  }
}

export default {
  fetch: app.fetch,
  scheduled: (controller, env, ctx) => ctx.waitUntil(followUp(env))
} satisfies ExportedHandler<AppEnv["Bindings"]>;
