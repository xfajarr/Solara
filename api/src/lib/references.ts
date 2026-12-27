import { COINGECKO_MARKETS, ROBINHOOD_TOKENS, marketId } from "../../../app/lib/markets.ts";
import type { PriceSource } from "../../../app/lib/markets.ts";
import { ASSETS } from "../../../app/lib/stellar/catalog.ts";
import { dollarRates } from "./reflector.ts";

export type Reference = { id: string; price: number; source: PriceSource; change7d: number | null; spark: number[] };
export type StockQuote = { id: string; current_price: number | null; price_change_percentage_7d_in_currency: number | null; sparkline_in_7d?: { price: number[] } };
export type Perp = { name: string; markPx: string };
export type Bond = { symbol: string; bondCurrency: string; tokenPriceDecimal: string };

const FUND_SHARE_DOLLARS: Record<string, number> = { BENJI: 1 };
const PEGGED_TO: Record<string, string> = { GBPZ: "GBP", EURZ: "EUR", EURC: "EUR", EURMTL: "EUR", ZARZ: "ZAR", NGNC: "NGN", ARS: "ARS", PEN: "PEN" };
const SPARK_POINTS = 8;
const TRADE_XYZ = "https://api.hyperliquid.xyz/info";
const ETHERFUSE = "https://api.etherfuse.com/lookup/stablebonds";
const TIMEOUT_MS = 15000;
const CLIENT = "price-reader/1.0";

const listed = (code: string) => ASSETS.find((asset) => asset.code === code);

export function thinned(prices: number[], points: number): number[] {
  if (prices.length <= points) return prices;
  return Array.from({ length: points }, (unused, index) => prices[Math.round(index * (prices.length - 1) / (points - 1))]);
}

export function stockReferences(quotes: StockQuote[]): Reference[] {
  return Object.entries(ROBINHOOD_TOKENS).flatMap(([code, coin]) => {
    const asset = listed(code);
    const quote = quotes.find((found) => found.id === coin);
    if (!asset || !quote || !quote.current_price || quote.current_price <= 0) return [];
    const change = quote.price_change_percentage_7d_in_currency;
    return [{ id: marketId(asset), price: quote.current_price, source: "coingecko" as const, change7d: change == null ? null : change / 100, spark: thinned(quote.sparkline_in_7d?.price || [], SPARK_POINTS) }];
  });
}

export function perpReferences(perps: Perp[], codes: string[]): Reference[] {
  return codes.flatMap((code) => {
    const asset = listed(code);
    const price = Number(perps.find((perp) => perp.name === "xyz:" + code)?.markPx);
    return asset && price > 0 ? [{ id: marketId(asset), price, source: "tradexyz" as const, change7d: null, spark: [] }] : [];
  });
}

export function bondReferences(bonds: Bond[], rates: Map<string, number>): Reference[] {
  return bonds.flatMap((bond) => {
    const asset = listed(bond.symbol);
    const rate = bond.bondCurrency === "USD" ? 1 : rates.get(bond.bondCurrency);
    const local = Number(bond.tokenPriceDecimal);
    if (!asset || asset.shelf !== "bonds" || !rate || !(local > 0)) return [];
    return [{ id: marketId(asset), price: local * rate, source: "issuer" as const, change7d: null, spark: [] }];
  });
}

export function peggedReferences(rates: Map<string, number>): Reference[] {
  const fixed = Object.entries(FUND_SHARE_DOLLARS).flatMap(([code, price]) => {
    const asset = listed(code);
    return asset ? [{ id: marketId(asset), price, source: "issuer" as const, change7d: null, spark: [] }] : [];
  });
  const pegged = Object.entries(PEGGED_TO).flatMap(([code, currency]) => {
    const asset = listed(code);
    const rate = rates.get(currency);
    return asset && rate ? [{ id: marketId(asset), price: rate, source: "reflector" as const, change7d: null, spark: [] }] : [];
  });
  return [...fixed, ...pegged];
}

async function get<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: "application/json", "User-Agent": CLIENT }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(new URL(url).hostname + " responded " + response.status);
  return (await response.json()) as T;
}

function missed(what: string, error: unknown): never[] {
  console.warn("No " + what + " this round: " + (error as Error).message);
  return [];
}

async function perps(): Promise<Perp[]> {
  const response = await fetch(TRADE_XYZ, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "metaAndAssetCtxs", dex: "xyz" }), signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!response.ok) throw new Error("trade.xyz responded " + response.status);
  const [meta, marks] = (await response.json()) as [{ universe: { name: string }[] }, { markPx: string }[]];
  return meta.universe.map((market, index) => ({ name: market.name, markPx: marks[index].markPx }));
}

async function stockPrices(codes: string[]): Promise<Reference[]> {
  if (!codes.length) return [];
  const exact = stockReferences(await get<StockQuote[]>(COINGECKO_MARKETS + Object.values(ROBINHOOD_TOKENS).join(",")).catch((error) => missed("CoinGecko stock prices", error)));
  const unpriced = codes.filter((code) => !exact.some((found) => found.id === marketId(listed(code)!)));
  const fallback = unpriced.length ? perpReferences(await perps().catch((error) => missed("trade.xyz stock prices", error)), unpriced) : [];
  return [...exact, ...fallback];
}

export async function referencesFor(wanted: Set<string>, now: number): Promise<Reference[]> {
  const codes = ASSETS.filter((asset) => wanted.has(marketId(asset))).map((asset) => asset.code);
  const [stocks, bonds] = await Promise.all([
    stockPrices(codes.filter((code) => ROBINHOOD_TOKENS[code])),
    get<{ stablebonds: Bond[] }>(ETHERFUSE).then((body) => body.stablebonds.filter((bond) => codes.includes(bond.symbol)), (error) => missed("bond values", error))
  ]);
  const currencies = [...new Set([...bonds.map((bond) => bond.bondCurrency), ...codes.flatMap((code) => PEGGED_TO[code] || [])])].filter((currency) => currency !== "USD");
  const rates = currencies.length ? await dollarRates(currencies, now) : new Map<string, number>();
  return [...stocks, ...bondReferences(bonds, rates), ...peggedReferences(rates)].filter((reference) => wanted.has(reference.id));
}
