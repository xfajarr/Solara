import { StockError, stockQuote } from "~/lib/sodax.server";
import { fromStroops, minReceive, toStroops } from "~/lib/stellar/amounts";
import { SODAX_ISSUER } from "~/lib/stellar/catalog";
import type { NetworkId, Offer } from "~/lib/stellar/types";

export type Leg = { code: string; issuer: string | null; contract: string };
export type OfferRequest = { network: NetworkId; sell: Leg; buy: Leg; amount: string };

const XOXNO: Record<NetworkId, string> = { public: "https://stellar-swap.xoxno.com", testnet: "https://testnet-stellar-swap.xoxno.com" };
const BROKER = "https://api.stellar.broker/quote";
const SLIPPAGE = "0.01";
const SLIPPAGE_BPS = 100;
const TIMEOUT_MS = 8000;
const BELOW_MINIMUM = /amount too low/i;

type XoxnoQuote = { amountOut?: string; amountOutMin?: string; routeXdr?: string; degraded?: boolean; hops?: { dex: string }[] };
type BrokerQuote = { status?: string; estimatedBuyingAmount?: string | number };

async function getJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  return response.ok ? ((await response.json()) as T) : null;
}

async function xoxno({ network, sell, buy, amount }: OfferRequest): Promise<Offer | null> {
  const query = new URLSearchParams({ from: sell.contract, to: buy.contract, amount_in: toStroops(amount).toString(), slippage: SLIPPAGE, platform: "aggregator" });
  const quote = await getJson<XoxnoQuote>(XOXNO[network] + "/api/v1/quote?" + query);
  if (!quote || quote.degraded || !quote.amountOut || !quote.amountOutMin || !quote.routeXdr) return null;
  return {
    venue: "xoxno",
    out: fromStroops(BigInt(quote.amountOut)),
    minOut: fromStroops(BigInt(quote.amountOutMin)),
    via: [...new Set((quote.hops || []).map((hop) => hop.dex.replace(/Clmm$/, "")))],
    route: quote.routeXdr,
    steps: (quote.hops || []).length
  };
}

const brokerAsset = (leg: Leg) => (leg.issuer ? leg.code + "-" + leg.issuer : "XLM");

async function broker({ network, sell, buy, amount }: OfferRequest): Promise<Offer | null> {
  if (network !== "public") return null;
  const query = new URLSearchParams({ sellingAsset: brokerAsset(sell), buyingAsset: brokerAsset(buy), sellingAmount: amount, slippageTolerance: SLIPPAGE });
  const quote = await getJson<BrokerQuote>(BROKER + "?" + query);
  const out = quote && quote.status === "success" ? Number(quote.estimatedBuyingAmount) : 0;
  return out > 0 ? { venue: "broker", out: out.toFixed(7), via: ["Stellar Broker"] } : null;
}

async function sodax({ network, sell, buy, amount }: OfferRequest): Promise<Offer | null> {
  if (network !== "public") return null;
  const quoted = await stockQuote(sell.contract, buy.contract, toStroops(amount).toString()).catch((error) => {
    if (error instanceof StockError && BELOW_MINIMUM.test(error.message)) return "0";
    throw error;
  });
  const out = BigInt(quoted);
  return out > 0n ? { venue: "sodax", out: fromStroops(out), minOut: minReceive(fromStroops(out), SLIPPAGE_BPS), via: ["SODAX"] } : null;
}

export async function offersFor(request: OfferRequest, stocksOpen: boolean): Promise<Offer[]> {
  const stock = request.buy.issuer === SODAX_ISSUER;
  const venues = !stock ? [xoxno, broker] : stocksOpen ? [sodax] : [];
  const found = await Promise.allSettled(venues.map((venue) => venue(request)));
  const unreached = found.find((result) => result.status === "rejected");
  if (stock && unreached) throw unreached.reason;
  return found.flatMap((result) => (result.status === "fulfilled" && result.value ? [result.value] : []));
}
