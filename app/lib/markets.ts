import type { AssetRef } from "./stellar/types.ts";

export type PriceSource = "exchange" | "issuer" | "oracle" | "reference";

export type Market = {
  id: string;
  price: number | null;
  source: PriceSource | null;
  change7d: number | null;
  volume7d: number;
  marketCap: number | null;
  holders: number | null;
  spark: number[];
  tradedAt: number | null;
  updatedAt: number;
};

export const PRICE_FROM: Record<PriceSource, string> = {
  exchange: "Price from this week's trades on the Stellar exchange.",
  issuer: "Price is the value its issuer publishes, in dollars.",
  oracle: "Price is its currency's rate from the Reflector oracle on Stellar.",
  reference: "Price of the Robinhood stock token it is backed by, from CoinGecko."
};

export const marketId = (ref: AssetRef) => (ref.issuer ? ref.code + ":" + ref.issuer : "XLM");

export async function loadMarkets(api: string, signal?: AbortSignal): Promise<Map<string, Market>> {
  const response = await fetch(api + "/v1/markets", { signal });
  if (!response.ok) throw new Error("Markets responded " + response.status);
  const body = (await response.json()) as { markets: Market[] };
  return new Map(body.markets.map((market) => [market.id, market]));
}
