import { Hono } from "hono";
import type { AppEnv } from "../env.ts";
import { dollarRates } from "../lib/reflector.ts";

export const ratesRoute = new Hono<AppEnv>();

ratesRoute.get("/", async (c) => {
  const rates = await dollarRates(["EUR", "GBP", "KRW"], Math.floor(Date.now() / 1000));
  c.header("Cache-Control", "public, max-age=300");
  return c.json({ source: "Reflector oracle", rates: Object.fromEntries(rates) });
});
