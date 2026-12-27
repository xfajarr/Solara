import { LISTED, loadMarket, marketId } from "./markets.ts";
import type { Market } from "./markets.ts";

type Row = { id: string; price: number | null; change_7d: number | null; volume_7d: number; market_cap: number | null; holders: number | null; spark: string; traded_at: number | null; updated_at: number };

const marketOf = (row: Row): Market => ({
  id: row.id, price: row.price, change7d: row.change_7d, volume7d: row.volume_7d, marketCap: row.market_cap, holders: row.holders,
  spark: JSON.parse(row.spark) as number[], tradedAt: row.traded_at, updatedAt: row.updated_at
});

export async function markets(db: D1Database): Promise<Market[]> {
  return (await db.prepare("SELECT * FROM markets ORDER BY volume_7d DESC").all<Row>()).results.map(marketOf);
}

export async function refreshMarkets(db: D1Database, batch: number, now: number): Promise<number> {
  const known = new Map((await db.prepare("SELECT id, updated_at FROM markets").all<{ id: string; updated_at: number }>()).results.map((row) => [row.id, row.updated_at]));
  const stalest = [...LISTED].sort((a, b) => (known.get(marketId(a)) ?? 0) - (known.get(marketId(b)) ?? 0)).slice(0, batch);
  const fresh = await Promise.all(stalest.map((ref) => loadMarket(ref, now).catch(() => null)));
  const save = db.prepare(
    "INSERT INTO markets (id, price, change_7d, volume_7d, market_cap, holders, spark, traded_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) "
    + "ON CONFLICT(id) DO UPDATE SET price = excluded.price, change_7d = excluded.change_7d, volume_7d = excluded.volume_7d, market_cap = excluded.market_cap, "
    + "holders = excluded.holders, spark = excluded.spark, traded_at = excluded.traded_at, updated_at = excluded.updated_at"
  );
  const rows = fresh.filter((market) => market !== null);
  if (rows.length) await db.batch(rows.map((m) => save.bind(m.id, m.price, m.change7d, m.volume7d, m.marketCap, m.holders, JSON.stringify(m.spark), m.tradedAt, m.updatedAt)));
  return rows.length;
}
