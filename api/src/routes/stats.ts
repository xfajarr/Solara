import { Hono } from "hono";
import type { AppEnv } from "../env.ts";
import { stats } from "../lib/store.ts";

export const statsRoute = new Hono<AppEnv>();

statsRoute.get("/", async (c) => {
  const network = c.req.query("network") === "testnet" ? "testnet" : "public";
  c.header("Cache-Control", "public, max-age=60");
  return c.json(await stats(c.env.DB, network, Math.floor(Date.now() / 1000)));
});
