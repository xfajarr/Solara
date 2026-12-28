import type { Asset } from "~/lib/stellar/types";
import { venueFor } from "~/lib/stellar/venues";
import type { EarnVenue } from "~/lib/stellar/venues";
import { WEB_ORIGIN } from "@/config";

type Pool = {
  pool: string;
  project: string;
  symbol: string;
  poolMeta: string | null;
  apy: number | null;
  apyReward: number | null;
  tvlUsd: number | null;
  exposure: string | null;
  spark: number[];
};

type Through = { asset: Asset; venue: null } | { asset: null; venue: EarnVenue };

export type Way = Through & { id: string; place: string; name: string; rate: number; rewards: boolean; size: number; spark: number[] };

const LARGE_POOL_USD = 1e6;
const MIN_RATE = 0.01;
const PROJECT_NAMES: Record<string, string> = {
  "blend-pools-v2": "Blend", "gami-labs": "Gami Labs", "ondo-yield-assets": "Ondo",
  "curve-dex": "Curve", defindex: "DeFindex", "blnt-v3": "BLNT", "xoxno-lending": "XOXNO"
};

export async function loadPools(signal: AbortSignal): Promise<Pool[]> {
  const response = await fetch(WEB_ORIGIN + "/api/yields", { signal });
  if (!response.ok) throw new Error("Rates responded " + response.status);
  return ((await response.json()) as { pools: Pool[] }).pools;
}

const paysOn = (pool: Pool, held: string) => pool.symbol === held || pool.symbol === "EARN" + held || (held === "USDC" && pool.symbol === "USDY");

function throughOf(pool: Pool, held: string, assets: Asset[]): Through | null {
  const asset = pool.symbol === held ? undefined : assets.find((listed) => listed.code === pool.symbol && listed.access === "quote");
  if (asset) return { asset, venue: null };
  const venue = venueFor(pool);
  return venue && !venue.closed ? { asset: null, venue } : null;
}

export function waysToEarn(pools: Pool[], held: string, assets: Asset[]): { best: Way | null; others: Way[] } {
  const ways = pools
    .filter((pool) => pool.exposure !== "multi" && paysOn(pool, held) && (pool.apy ?? 0) >= MIN_RATE)
    .flatMap((pool): Way[] => {
      const through = throughOf(pool, held, assets);
      const place = PROJECT_NAMES[pool.project] ?? pool.project;
      return through ? [{ ...through, id: pool.pool, place, name: pool.poolMeta ?? "Lending pool", rate: pool.apy ?? 0, rewards: (pool.apyReward ?? 0) > 0, size: pool.tvlUsd ?? 0, spark: pool.spark }] : [];
    })
    .sort((a, b) => b.rate - a.rate);
  const large = ways.filter((way) => way.size >= LARGE_POOL_USD);
  const best = large.find((way) => way.venue?.kind !== "vault") ?? large[0] ?? null;
  const small = ways.filter((way) => !large.includes(way));
  return { best, others: [...large.filter((way) => way !== best), ...small] };
}
