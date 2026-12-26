import { NO_SELLERS, loadBuy, planFor } from "./plan";
import type { PlaceOrder } from "./plan";

export const classicOrder: PlaceOrder = async (job, shown, sign, onStep) => {
  const { network, source, target, amount, account } = job;
  const [buy, quotes] = await Promise.all([loadBuy(), import("~/lib/stellar/quotes")]);
  const quote = await quotes.quoteOne(network, source, target, amount);
  if (!quote) return { ok: false, message: NO_SELLERS };
  const plan = await planFor(job, quote);
  if (plan.problems.length) return { ok: false, message: plan.problems[0] };
  if (Number(quote.raw) < Number(shown.destMin)) return { ok: false, quote, plan };

  const signed = await sign(buy.buildBuyXdr({ network, account, source, target, amount, destMin: shown.destMin, path: quote.path, needsTrustline: plan.needsTrustline }));
  onStep("sending");
  const outcome = await buy.submit(network, signed);
  return { ok: true, outcome, received: outcome.status === "success" ? await buy.receivedAmount(network, outcome.hash) : null };
};
