import { ASSETS } from "./stellar/catalog.ts";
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

export type StockQuote = { id: string; current_price: number | null; price_change_percentage_7d_in_currency: number | null; sparkline_in_7d?: { price: number[] } };

const SPARK_POINTS = 8;

export function thinned(prices: number[], points: number): number[] {
  if (prices.length <= points) return prices;
  return Array.from({ length: points }, (unused, index) => prices[Math.round(index * (prices.length - 1) / (points - 1))]);
}

export function stockPrice(quote: StockQuote | undefined): Pick<Market, "price" | "source" | "change7d" | "spark"> | null {
  if (!quote || !quote.current_price || quote.current_price <= 0) return null;
  const change = quote.price_change_percentage_7d_in_currency;
  return { price: quote.current_price, source: "coingecko", change7d: change == null ? null : change / 100, spark: thinned(quote.sparkline_in_7d?.price || [], SPARK_POINTS) };
}

export const marketId = (ref: AssetRef) => (ref.issuer ? ref.code + ":" + ref.issuer : "XLM");

export async function loadMarkets(api: string, signal?: AbortSignal): Promise<Map<string, Market>> {
  const response = await fetch(api + "/v1/markets", { signal });
  if (!response.ok) throw new Error("Markets responded " + response.status);
  const body = (await response.json()) as { markets: Market[] };
  return withStockPrices(new Map(body.markets.map((market) => [market.id, market])), signal);
}

async function withStockPrices(markets: Map<string, Market>, signal?: AbortSignal): Promise<Map<string, Market>> {
  const unpriced = ASSETS.filter((asset) => ROBINHOOD_TOKENS[asset.code] && markets.get(marketId(asset))?.price == null);
  if (!unpriced.length) return markets;
  const quotes = await fetch(COINGECKO_MARKETS + unpriced.map((asset) => ROBINHOOD_TOKENS[asset.code]).join(","), { signal })
    .then((response) => (response.ok ? (response.json() as Promise<StockQuote[]>) : []), () => [] as StockQuote[]);
  const now = Math.floor(Date.now() / 1000);
  for (const asset of unpriced) {
    const id = marketId(asset);
    const found = stockPrice(quotes.find((quote) => quote.id === ROBINHOOD_TOKENS[asset.code]));
    const known = markets.get(id) || { id, volume7d: 0, marketCap: null, holders: null, tradedAt: null, updatedAt: now };
    if (found) markets.set(id, { ...known, ...found, pricedAt: now });
  }
  return markets;
}
