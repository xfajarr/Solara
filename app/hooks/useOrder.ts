import { useEffect, useState } from "react";
import { classicOrder } from "~/lib/orders/classic";
import { loadBuy, planFor } from "~/lib/orders/plan";
import type { PlaceOrder, Signer } from "~/lib/orders/plan";
import { routerOrder } from "~/lib/orders/router";
import { resumeStockOrder, stockOrder } from "~/lib/orders/stock";
import type { Account, Asset, Network, Plan, Source, SwapRoute } from "~/lib/stellar/types";

export type Review =
  | { step: "review" | "signing" | "sending" | "filling"; quote: SwapRoute; plan: Plan; notice?: string }
  | { step: "done"; hash: string; received: string | null }
  | { step: "error"; message: string };

type PlanRequest = { account: Account | null | undefined; source: Source; target: Asset | undefined; amount: string | null; route: SwapRoute | null };

type Order = { network: Network; address: string | null; source: Source; target: Asset | undefined; amount: string | null; onSent: (hash: string) => void; onDone: (hash: string) => void };

const PRICE_MOVED = "The price just changed. Check the new amount before you confirm.";

function placeFor(route: SwapRoute): PlaceOrder {
  if (!route.offer) return classicOrder;
  return route.offer.venue === "sodax" ? stockOrder : routerOrder;
}

export function usePlan({ account, source, target, amount, route }: PlanRequest): Plan | null {
  const [plan, setPlan] = useState<Plan | null>(null);

  useEffect(() => {
    if (!account || !target || !amount || !route) {
      setPlan(null);
      return;
    }
    let cancelled = false;
    planFor({ account, source, target, amount }, route).then((found) => { if (!cancelled) setPlan(found); });
    return () => { cancelled = true; };
  }, [account, source, target, amount, route]);

  return plan;
}

export function useOrder({ network, address, source, target, amount, onSent, onDone }: Order) {
  const [review, setReview] = useState<Review | null>(null);

  useEffect(resumeStockOrder, []);

  const fail = (message: string) => setReview({ step: "error", message });

  const confirm = async () => {
    if (!review || review.step !== "review" || !address || !amount || !target) return;
    const shown = review;
    setReview({ ...shown, step: "signing", notice: undefined });
    try {
      const [buy, wallet] = await Promise.all([loadBuy(), import("~/lib/wallet.client")]);
      const walletNetwork = await wallet.walletPassphrase();
      if (walletNetwork && walletNetwork !== network.passphrase) return fail("Your wallet is on a different network. Switch it to " + network.label + " and try again.");
      const account = await buy.loadAccount(network, address);
      if (!account) return fail("This wallet has no funds on " + network.label + " yet.");

      const sign: Signer = async (built) => {
        const signed = await wallet.sign(built, address, network.passphrase);
        if (!buy.isSameTransaction(network, built, signed)) throw new Error("Your wallet returned a different transaction than the one shown, so Solara did not send it");
        onSent(buy.transactionHash(network, signed));
        return signed;
      };
      const attempt = await placeFor(shown.quote)({ network, address, source, target, amount, account }, shown.plan, sign, (step) => setReview({ ...shown, step, notice: undefined }));

      if (!attempt.ok) {
        if ("message" in attempt) return fail(attempt.message);
        setReview({ step: "review", quote: attempt.quote, plan: attempt.plan, notice: PRICE_MOVED });
        return;
      }
      if (attempt.outcome.status === "failed") return fail(buy.explain(attempt.outcome.codes));
      if (attempt.outcome.status === "expired") return fail("The order expired without going through. Nothing was swapped.");
      setReview({ step: "done", hash: attempt.outcome.hash, received: attempt.received });
      onDone(attempt.outcome.hash);
    } catch (error) {
      const message = (error as { message?: string }).message || "";
      fail(/reject|denied|declin|cancel/i.test(message) ? "You cancelled in your wallet. Nothing was sent." : "Something went wrong before the order was sent" + (message ? ": " + message : "") + ".");
    }
  };

  return {
    review,
    open: (quote: SwapRoute, plan: Plan) => setReview({ step: "review", quote, plan }),
    close: () => setReview(null),
    confirm
  };
}
