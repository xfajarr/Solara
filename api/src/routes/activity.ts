import { Hono } from "hono";
import type { NetworkId } from "../../../app/lib/stellar/types.ts";
import type { AppEnv } from "../env.ts";
import { prove } from "../lib/chain.ts";
import { forget, recent, record, wait } from "../lib/store.ts";

const HASH = /^[0-9a-f]{64}$/;
const WALLET = /^G[A-Z2-7]{55}$/;
const MAX_BODY = 512;
const LIST_SIZE = 30;

const networkOf = (value: unknown): NetworkId | null => (value === "public" || value === "testnet" ? value : null);

export const activity = new Hono<AppEnv>();

activity.post("/", async (c) => {
  const limiter = c.env.WRITE_LIMIT;
  if (limiter && !(await limiter.limit({ key: c.req.header("cf-connecting-ip") || "unknown" })).success) return c.json({ error: "Too many requests. Wait a minute and try again." }, 429);

  const text = await c.req.text();
  if (text.length > MAX_BODY) return c.json({ error: "Request is too large." }, 413);
  let body: { network?: unknown; hash?: unknown };
  try {
    body = JSON.parse(text);
  } catch (error) {
    return c.json({ error: "Body must be JSON." }, 400);
  }
  const network = networkOf(body?.network);
  const hash = typeof body?.hash === "string" ? body.hash.toLowerCase() : "";
  if (!network || !HASH.test(hash)) return c.json({ error: "A network and a transaction hash are required." }, 400);

  const now = Math.floor(Date.now() / 1000);
  const proof = await prove(network, hash);
  if (proof === "missing") {
    await wait(c.env.DB, network, hash, now);
    return c.json({ hash, status: "waiting" }, 202);
  }
  if (proof === "unknown") {
    await forget(c.env.DB, network, hash);
    return c.json({ error: "That transaction is not a completed buy, deposit or withdrawal." }, 422);
  }
  await record(c.env.DB, network, hash, proof, now);
  return c.json({ hash, status: "recorded", ...proof }, 201);
});

activity.get("/", async (c) => {
  const network = networkOf(c.req.query("network"));
  const wallet = c.req.query("wallet") || "";
  if (!network || !WALLET.test(wallet)) return c.json({ error: "A network and a wallet address are required." }, 400);
  return c.json({ entries: await recent(c.env.DB, network, wallet, LIST_SIZE) });
});
