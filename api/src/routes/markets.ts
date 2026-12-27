import { Hono } from "hono";
import type { AppEnv } from "../env.ts";
import { LISTED } from "../lib/markets.ts";
import { markets, refreshMarkets } from "../lib/marketStore.ts";

export const REFRESH_BATCH = 12;

export const marketsRoute = new Hono<AppEnv>();

marketsRoute.get("/", async (c) => {
  const found = await markets(c.env.DB);
  if (found.length < LISTED.length) c.executionCtx.waitUntil(refreshMarkets(c.env.DB, REFRESH_BATCH, Math.floor(Date.now() / 1000)));
  c.header("Cache-Control", "public, max-age=60");
  return c.json({ markets: found });
});
