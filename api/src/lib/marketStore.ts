import { LISTED, loadMarket, marketId } from "./markets.ts";
import type { Market } from "./markets.ts";
import { referencesFor } from "./references.ts";

type Row = {
  id: string; price: number | null; source: Market["source"]; priced_at: number | null; change_7d: number | null; volume_7d: number; supply: number | null;
  holders: number | null; spark: string; traded_at: number | null; updated_at: number;
};

const marketOf = (row: Row): Market => ({
  id: row.id, price: row.price, source: row.price === null ? null : row.source, pricedAt: row.price === null ? null : row.priced_at, change7d: row.change_7d, volume7d: row.volume_7d,
  marketCap: row.price !== null && row.supply !== null ? row.price * row.supply : null, holders: row.holders,
  spark: JSON.parse(row.spark) as number[], tradedAt: row.traded_at, updatedAt: row.updated_at
});

export async function markets(db: D1Database): Promise<Market[]> {
  return (await db.prepare("SELECT * FROM markets ORDER BY volume_7d DESC").all<Row>()).results.map(marketOf);
}

export async function refreshMarkets(db: D1Database, batch: number, now: number): Promise<number> {
  const known = new Map((await db.prepare("SELECT id, updated_at FROM markets").all<{ id: string; updated_at: number }>()).results.map((row) => [row.id, row.updated_at]));
  const stalest = [...LISTED].sort((a, b) => (known.get(marketId(a)) ?? 0) - (known.get(marketId(b)) ?? 0)).slice(0, batch);
  const fresh = await Promise.all(stalest.map((ref) => loadMarket(ref, now).catch(() => null)));
  const traded = db.prepare(
    "INSERT INTO markets (id, price, source, change_7d, volume_7d, supply, holders, spark, traded_at, updated_at, priced_at) VALUES (?, ?, 'exchange', ?, ?, ?, ?, ?, ?, ?, ?) "
    + "ON CONFLICT(id) DO UPDATE SET price = excluded.price, source = 'exchange', priced_at = excluded.priced_at, change_7d = excluded.change_7d, volume_7d = excluded.volume_7d, supply = excluded.supply, "
    + "holders = excluded.holders, spark = excluded.spark, traded_at = excluded.traded_at, updated_at = excluded.updated_at"
  );
  const untraded = db.prepare(
    "INSERT INTO markets (id, volume_7d, supply, holders, traded_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) "
    + "ON CONFLICT(id) DO UPDATE SET volume_7d = excluded.volume_7d, supply = excluded.supply, holders = excluded.holders, traded_at = excluded.traded_at, updated_at = excluded.updated_at, "
    + "price = CASE WHEN markets.source = 'exchange' THEN NULL ELSE markets.price END, source = CASE WHEN markets.source = 'exchange' THEN NULL ELSE markets.source END, "
    + "change_7d = CASE WHEN markets.source = 'exchange' THEN NULL ELSE markets.change_7d END, spark = CASE WHEN markets.source = 'exchange' THEN '[]' ELSE markets.spark END"
  );
  const rows = fresh.filter((market) => market !== null);
  if (rows.length) {
    await db.batch(rows.map((m) => (m.price !== null
      ? traded.bind(m.id, m.price, m.change7d, m.volume7d, m.supply, m.holders, JSON.stringify(m.spark), m.tradedAt, m.updatedAt, m.updatedAt)
      : untraded.bind(m.id, m.volume7d, m.supply, m.holders, m.tradedAt, m.updatedAt))));
  }
  await fillGaps(db, now);
  return rows.length;
}

const PAST_EVERY_SECONDS = 1800;
const RUN_SECONDS = 120;

export async function fillGaps(db: D1Database, now: number): Promise<number> {
  const gaps = await db.prepare("SELECT id, spark FROM markets WHERE price IS NULL OR (source IS NOT NULL AND source != 'exchange')").all<{ id: string; spark: string }>();
  if (!gaps.results.length) return 0;
  const withPast = now % PAST_EVERY_SECONDS < RUN_SECONDS || gaps.results.some((row) => row.spark === "[]");
  const references = await referencesFor(new Set(gaps.results.map((row) => row.id)), now, withPast);
  const fill = db.prepare(
    "UPDATE markets SET price = ?1, source = ?2, change_7d = COALESCE(?3, change_7d), spark = CASE WHEN ?4 = '[]' THEN spark ELSE ?4 END, priced_at = ?5 "
    + "WHERE id = ?6 AND (price IS NULL OR (source IS NOT NULL AND source != 'exchange'))"
  );
  if (references.length) await db.batch(references.map((found) => fill.bind(found.price, found.source, found.change7d, JSON.stringify(found.spark), now, found.id)));
  return references.length;
}
