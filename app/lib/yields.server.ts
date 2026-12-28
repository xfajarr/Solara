import { cached } from "./cache.server";
import { thinned } from "./markets";
import { venueFor } from "./stellar/venues";

export type Pool = {
  pool: string; project: string; symbol: string; poolMeta: string | null; apy: number | null; apyReward: number | null; apyMean30d: number | null; tvlUsd: number | null;
  exposure: string | null; spark: number[];
};
export type Yields = { at: number; pools: Pool[] };
type Listed = Omit<Pool, "spark">;

const YIELD_FEED = "https://yields.llama.fi/pools";
const RATE_CHART = "https://yields.llama.fi/chart/";
const SPARK_DAYS = 30;
const SPARK_POINTS = 24;
const HISTORY_WAIT_MS = 6000;
const NO_HISTORY = new Map<string, number[]>();

const pools = cached(async (): Promise<Listed[]> => {
  const response = await fetch(YIELD_FEED, { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error("DeFiLlama responded " + response.status);
  const feed = (await response.json()) as { data: (Listed & { chain: string })[] };
  return feed.data
    .filter((pool) => pool.chain === "Stellar")
    .map(({ pool, project, symbol, poolMeta, apy, apyReward, apyMean30d, tvlUsd, exposure }) => ({ pool, project, symbol, poolMeta, apy, apyReward, apyMean30d, tvlUsd, exposure }));
}, 10 * 60 * 1000);

async function rateHistory(id: string): Promise<number[]> {
  const response = await fetch(RATE_CHART + id, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) return [];
  const chart = (await response.json()) as { data: { apy: number | null }[] };
  return thinned(chart.data.slice(-SPARK_DAYS).map((day) => day.apy ?? 0), SPARK_POINTS);
}

const histories = cached(async (): Promise<Map<string, number[]>> => {
  const shown = (await pools()).data.filter((pool) => pool.exposure !== "multi" && (venueFor(pool) !== null || pool.symbol === "USDY"));
  const found = await Promise.all(shown.map((pool) => rateHistory(pool.pool).catch(() => [])));
  return new Map(shown.map((pool, index) => [pool.pool, found[index]]));
}, 6 * 60 * 60 * 1000);

export async function stellarYields(): Promise<Yields> {
  const { at, data } = await pools();
  const past = await Promise.race([
    histories().then((history) => history.data, () => NO_HISTORY),
    new Promise<Map<string, number[]>>((resolve) => setTimeout(() => resolve(NO_HISTORY), HISTORY_WAIT_MS))
  ]);
  return { at, pools: data.map((pool) => ({ ...pool, spark: past.get(pool.pool) || [] })) };
}
