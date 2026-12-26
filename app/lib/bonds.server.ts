import { cached } from "./cache.server";

export type IssuerPrice = { price: number; currency: string };
export type Bonds = { at: number; prices: Record<string, IssuerPrice> };

const ETHERFUSE_BONDS = "https://api.etherfuse.com/lookup/stablebonds";

const prices = cached(async (): Promise<Record<string, IssuerPrice>> => {
  const response = await fetch(ETHERFUSE_BONDS, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Etherfuse responded " + response.status);
  const body = (await response.json()) as { stablebonds: { symbol: string; bondCurrency: string; tokenPriceDecimal: string }[] };
  const found: Record<string, IssuerPrice> = {};
  for (const bond of body.stablebonds) {
    const price = Number(bond.tokenPriceDecimal);
    if (bond.symbol && bond.bondCurrency && price > 0) found[bond.symbol] = { price, currency: bond.bondCurrency };
  }
  return found;
}, 10 * 60 * 1000);

export async function issuerBondPrices(): Promise<Bonds> {
  const { at, data } = await prices();
  return { at, prices: data };
}
