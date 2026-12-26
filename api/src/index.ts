import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./env.ts";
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

export default app;
