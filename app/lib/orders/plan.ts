import { toStroops } from "~/lib/stellar/amounts";
import type { Account, Asset, Network, Outcome, Plan, Source, SwapRoute } from "~/lib/stellar/types";

export type Job = { network: Network; address: string; source: Source; target: Asset; amount: string; account: Account };

export type Signer = (xdr: string) => Promise<string>;

export type Progress = (step: "sending" | "filling") => void;

export type Attempt =
  | { ok: false; message: string }
  | { ok: false; quote: SwapRoute; plan: Plan }
  | { ok: true; outcome: Outcome; received: string | null };

export type PlaceOrder = (job: Job, shown: Plan, sign: Signer, onStep: Progress) => Promise<Attempt>;

export const NO_SELLERS = "There are no sellers for this amount right now. Nothing was swapped.";

export const loadBuy = () => import("~/lib/stellar/buy");

export async function planFor({ account, source, target, amount }: Pick<Job, "account" | "source" | "target" | "amount">, route: SwapRoute): Promise<Plan> {
  const buy = await loadBuy();
  const quotes = await import("~/lib/stellar/quotes");
  const swapFee = route.offer && route.offer.venue === "xoxno" ? toStroops(quotes.routerFeeXlm(route.offer.steps).toFixed(7)) : buy.STOCK_MAX_FEE;
  const routed = route.offer ? { swapFee, minOut: route.offer.minOut } : {};
  return buy.planBuy({ account, source, target, amount, quotedOut: route.raw, ...routed });
}
