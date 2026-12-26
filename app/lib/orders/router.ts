import { toStroops } from "~/lib/stellar/amounts";
import { loadOffers } from "./offers";
import { NO_SELLERS, loadBuy, planFor } from "./plan";
import type { PlaceOrder } from "./plan";

export const routerOrder: PlaceOrder = async (job, shown, sign, onStep) => {
  const { network, address, source, target, amount } = job;
  const [buy, quotes, router] = await Promise.all([loadBuy(), import("~/lib/stellar/quotes"), import("~/lib/stellar/router")]);
  const quote = quotes.bestRoute(null, await loadOffers({ network, source, target, amount }));
  if (!quote || !quote.offer || quote.offer.venue !== "xoxno") return { ok: false, message: NO_SELLERS };
  const plan = await planFor(job, quote);
  if (plan.problems.length) return { ok: false, message: plan.problems[0] };
  if (toStroops(plan.destMin) < toStroops(shown.destMin)) return { ok: false, quote, plan };

  const prepared = await router.prepareRouterSwap({
    network, address, sell: buy.contractId(network, source), buy: buy.contractId(network, target), amountIn: toStroops(amount), route: quote.offer.route, minOut: toStroops(shown.destMin)
  });
  const signed = await sign(prepared.xdr);
  onStep("sending");
  return { ok: true, ...(await router.sendRouterSwap(network, signed)) };
};
