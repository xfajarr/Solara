import { ASSETS, SOURCES } from "../../../app/lib/stellar/catalog.ts";
import { HORIZON } from "../../../app/lib/stellar/networks.ts";
import type { AssetRef } from "../../../app/lib/stellar/types.ts";

export type Market = {
  id: string;
  price: number | null;
  change7d: number | null;
  volume7d: number;
  marketCap: number | null;
  holders: number | null;
  spark: number[];
  tradedAt: number | null;
  updatedAt: number;
};
export type DayBucket = { timestamp: string; avg: string; counter_volume: string };
export type Supply = { accounts: { authorized: number }; balances: { authorized: string }; liquidity_pools_amount: string; contracts_amount: string; claimable_balances_amount: string };

const DAY = 86400;
const WEEK_BUCKETS = 8;
const FRESH_FOR_SECONDS = 7 * DAY;
const TIMEOUT_MS = 12000;
const DOLLAR = SOURCES[0];

export const marketId = (ref: AssetRef) => (ref.issuer ? ref.code + ":" + ref.issuer : "XLM");

export const LISTED: AssetRef[] = [...SOURCES, ...ASSETS]
  .map(({ code, issuer }) => ({ code, issuer: issuer || null }))
  .filter((ref, index, all) => all.findIndex((other) => marketId(other) === marketId(ref)) === index);

function side(name: "base" | "counter", asset: AssetRef): string {
  if (!asset.issuer) return name + "_asset_type=native";
  return name + "_asset_type=" + (asset.code.length > 4 ? "credit_alphanum12" : "credit_alphanum4") + "&" + name + "_asset_code=" + asset.code + "&" + name + "_asset_issuer=" + asset.issuer;
}

export function summarize(ref: AssetRef, buckets: DayBucket[], supply: Supply | null, now: number): Market {
  const isDollar = marketId(ref) === marketId(DOLLAR);
  const days = buckets.map((bucket) => ({ at: Number(bucket.timestamp) / 1000, price: Number(bucket.avg), volume: Number(bucket.counter_volume) })).filter((day) => day.price > 0).reverse();
  const last = days[days.length - 1];
  const fresh = Boolean(last) && now - last.at <= FRESH_FOR_SECONDS;
  const price = isDollar ? 1 : fresh ? last.price : null;
  const week = days.filter((day) => now - day.at <= FRESH_FOR_SECONDS + DAY);
  const units = supply
    ? Number(supply.balances.authorized) + Number(supply.liquidity_pools_amount) + Number(supply.contracts_amount) + Number(supply.claimable_balances_amount)
    : null;
  return {
    id: marketId(ref),
    price,
    change7d: fresh && week.length > 1 ? last.price / week[0].price - 1 : isDollar ? 0 : null,
    volume7d: week.reduce((sum, day) => sum + day.volume, 0),
    marketCap: price !== null && units !== null ? units * price : null,
    holders: supply ? supply.accounts.authorized : null,
    spark: fresh ? week.map((day) => day.price) : [],
    tradedAt: last ? last.at : null,
    updatedAt: now
  };
}

async function get<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error("Horizon responded " + response.status);
  return (await response.json()) as T;
}

export async function loadMarket(ref: AssetRef, now: number): Promise<Market> {
  const trades = marketId(ref) === marketId(DOLLAR)
    ? Promise.resolve([])
    : get<{ _embedded: { records: DayBucket[] } }>(HORIZON + "/trade_aggregations?" + side("base", ref) + "&" + side("counter", DOLLAR) + "&resolution=" + DAY * 1000 + "&limit=" + WEEK_BUCKETS + "&order=desc")
      .then((body) => body._embedded.records, () => []);
  const supply = ref.issuer
    ? get<{ _embedded: { records: Supply[] } }>(HORIZON + "/assets?asset_code=" + ref.code + "&asset_issuer=" + ref.issuer).then((body) => body._embedded.records[0] || null, () => null)
    : Promise.resolve(null);
  return summarize(ref, await trades, await supply, now);
}
