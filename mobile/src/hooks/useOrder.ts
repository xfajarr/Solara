import { classicOrder } from "~/lib/orders/classic";
import { explain, loadAccount } from "~/lib/stellar/buy";
import type { Asset, Network, Plan, Source, SwapRoute } from "~/lib/stellar/types";
import { toStroops } from "~/lib/stellar/amounts";
import type { Wallet } from "@/session";
import { useTransaction } from "@/hooks/useTransaction";
import type { Transaction } from "@/hooks/useTransaction";

export type OrderJob = { source: Source; target: Asset; amount: string; quote: SwapRoute; impact: number | null; plan: Plan };

type Request = { network: Network; wallet: Wallet; onDone: () => void };

const ACCOUNT_MS = 15000;
const PRICE_MOVED = "The price just changed. Check the new amount.";

export function useOrder({ network, wallet, onDone }: Request): Transaction<OrderJob> {
  return useTransaction<OrderJob>({
    network,
    wallet,
    onDone,
    perform: async (job, owner, sign) => {
      const account = await loadAccount(network, owner, AbortSignal.timeout(ACCOUNT_MS));
      if (!account) return { step: "error", message: "This wallet has no funds yet." };
      const { source, target, amount, plan } = job;
      const buySign = (xdr: string) => sign(xdr, { flow: "buy", source, target, amount, destMin: plan.destMin, maxFee: toStroops(plan.maxFee) });
      const attempt = await classicOrder({ network, address: owner, source, target, amount, account }, plan, buySign, () => undefined);
      if (!attempt.ok) {
        if ("message" in attempt) return { step: "error", message: attempt.message };
        return { step: "review", job: { ...job, quote: attempt.quote, plan: attempt.plan }, notice: PRICE_MOVED };
      }
      if (attempt.outcome.status === "failed") return { step: "error", message: explain(attempt.outcome.codes) };
      if (attempt.outcome.status === "expired") return { step: "error", message: "The order expired without going through. Nothing was swapped." };
      return { step: "done", job, hash: attempt.outcome.hash, received: attempt.received };
    }
  });
}
