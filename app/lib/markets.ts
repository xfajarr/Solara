import type { AssetRef } from "./stellar/types.ts";

export type PriceSource = "exchange" | "issuer" | "reflector" | "coingecko" | "tradexyz";

export type Market = {
  id: string;
  price: number | null;
  source: PriceSource | null;
  pricedAt: number | null;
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
  reflector: "Price is its currency's rate from the Reflector oracle on Stellar.",
  coingecko: "Price of the Robinhood stock token it is backed by, from CoinGecko.",
  tradexyz: "Price of the share on trade.xyz, where it trades around the clock."
};

export const ROBINHOOD_TOKENS: Record<string, string> = {
  NVDA: "nvidia-robinhood-tokenized-stock",
  AAPL: "apple-robinhood-tokenized-stock",
  TSLA: "tesla-robinhood-tokenized-stock",
  GOOGL: "alphabet-class-a-robinhood-tokenized-stock",
  AMZN: "amazon-robinhood-tokenized-stock",
  MSFT: "microsoft-robinhood-tokenized-stock",
  META: "meta-platforms-robinhood-tokenized-stock",
  COIN: "coinbase-robinhood-tokenized-stock",
  SPY: "spdr-s-p-500-etf-trust-robinhood-tokenized-stock",
  QQQ: "invesco-qqq-robinhood-tokenized-stock",
  SGOV: "ishares-0-3-month-treasury-bond-etf-robinhood-tokenized-stock",
  GLD: "spdr-gold-shares-robinhood-token"
};

export const COINGECKO_MARKETS = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&sparkline=true&price_change_percentage=7d&ids=";

export const marketId = (ref: AssetRef) => (ref.issuer ? ref.code + ":" + ref.issuer : "XLM");

export async function loadMarkets(api: string, signal?: AbortSignal): Promise<Map<string, Market>> {
  const response = await fetch(api + "/v1/markets", { signal });
  if (!response.ok) throw new Error("Markets responded " + response.status);
  const body = (await response.json()) as { markets: Market[] };
  return new Map(body.markets.map((market) => [market.id, market]));
}
