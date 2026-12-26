import { cached } from "./cache.server";

export type Pool = { pool: string; project: string; symbol: string; poolMeta: string | null; apy: number | null; apyReward: number | null; apyMean30d: number | null; tvlUsd: number | null; exposure: string | null };
export type Yields = { at: number; pools: Pool[] };

const YIELD_FEED = "https://yields.llama.fi/pools";

const pools = cached(async (): Promise<Pool[]> => {
  const response = await fetch(YIELD_FEED, { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error("DeFiLlama responded " + response.status);
  const feed = (await response.json()) as { data: (Pool & { chain: string })[] };
  return feed.data
    .filter((pool) => pool.chain === "Stellar")
    .map(({ pool, project, symbol, poolMeta, apy, apyReward, apyMean30d, tvlUsd, exposure }) => ({ pool, project, symbol, poolMeta, apy, apyReward, apyMean30d, tvlUsd, exposure }));
}, 10 * 60 * 1000);

export async function stellarYields(): Promise<Yields> {
  const { at, data } = await pools();
  return { at, pools: data };
}
