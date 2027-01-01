import { USDC } from "./catalog.ts";
import { HORIZON } from "./networks.ts";
import type { Asset, AssetRef, BuyableOffer, Network, Offer, Source, SwapRoute } from "./types.ts";

type PathHop = { asset_type: string; asset_code?: string; asset_issuer?: string };

export type PathRecord = {
  destination_asset_type: string;
  destination_asset_code?: string;
  destination_asset_issuer?: string;
  destination_amount: string;
  path: PathHop[];
};

const HORIZON_ASSETS_PER_REQUEST = 10;
const ROUTER_MIN_GAIN = 0.003;
const ROUTER_FEE_PER_STEP_XLM = 0.07;
const ROUTER_FEE_LIMIT_XLM = 2;

export const routerFeeXlm = (steps: number) => Math.min(Math.max(steps, 1) * ROUTER_FEE_PER_STEP_XLM, ROUTER_FEE_LIMIT_XLM);

export function afterRouterFee(offer: BuyableOffer, amount: number, xlmInSource: number | null): number {
  if (offer.venue !== "xoxno") return Number(offer.out);
  if (xlmInSource === null || !(amount > 0)) return 0;
  return Number(offer.out) * Math.max(1 - routerFeeXlm(offer.steps) * xlmInSource / amount, 0);
}

export function batches<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export function pathsUrl(amount: string, assets: { id: string }[], source: AssetRef = USDC, horizon: string = HORIZON): string {
  const from: Record<string, string> = source.issuer
    ? { source_asset_type: "credit_alphanum4", source_asset_code: source.code, source_asset_issuer: source.issuer }
    : { source_asset_type: "native" };
  const query = new URLSearchParams({
    ...from,
    source_amount: amount,
    destination_assets: assets.map((asset) => asset.id).join(",")
  });
  return horizon + "/paths/strict-send?" + query;
}

const hopRef = (hop: PathHop): AssetRef => (hop.asset_type === "native" ? { code: "XLM", issuer: null } : { code: hop.asset_code as string, issuer: hop.asset_issuer as string });

export function bestRoutes(records: PathRecord[]): Map<string, SwapRoute> {
  const best = new Map<string, SwapRoute>();
  for (const record of records) {
    const id = record.destination_asset_type === "native"
      ? "native"
      : record.destination_asset_code + ":" + record.destination_asset_issuer;
    const out = Number(record.destination_amount);
    if (!Number.isFinite(out) || out <= 0) continue;
    const known = best.get(id);
    if (known && known.out >= out) continue;
    const path = record.path.map(hopRef);
    best.set(id, { out, raw: record.destination_amount, path, hops: path.map((hop) => hop.code) });
  }
  return best;
}

async function pathRecords(url: string, signal?: AbortSignal): Promise<PathRecord[]> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Horizon responded " + response.status);
  const body = (await response.json()) as { _embedded: { records: PathRecord[] } };
  return body._embedded.records;
}

export async function fetchRoutes(horizon: string, amount: string, source: Source, assets: Asset[], signal?: AbortSignal): Promise<Map<string, SwapRoute>> {
  const quotable = assets.filter((asset) => asset.access === "quote" && asset.id !== source.id);
  const pages = await Promise.all(batches(quotable, HORIZON_ASSETS_PER_REQUEST).map((group) => pathRecords(pathsUrl(amount, group, source, horizon), signal)));
  return bestRoutes(pages.flat());
}

export async function quoteOne(network: Network, source: AssetRef, target: Asset, amount: string, signal?: AbortSignal): Promise<SwapRoute | null> {
  return bestRoutes(await pathRecords(pathsUrl(amount, [target], source, network.horizon), signal)).get(target.id) || null;
}

export function bestRoute(classic: SwapRoute | null, offers: Offer[], worth: (offer: BuyableOffer) => number = (offer) => Number(offer.out)): SwapRoute | null {
  const offer = offers.filter((found): found is BuyableOffer => found.venue !== "broker").sort((a, b) => Number(b.out) - Number(a.out))[0];
  if (!offer) return classic;
  if (classic && worth(offer) <= classic.out * (1 + ROUTER_MIN_GAIN)) return classic;
  return { out: Number(offer.out), raw: offer.out, path: [], hops: offer.via, offer };
}
