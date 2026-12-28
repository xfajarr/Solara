import { balanceLine, buildTrustXdr, explain, loadAccount, spendable, submit } from "~/lib/stellar/buy";
import { USDC } from "~/lib/stellar/catalog";
import type { Account, AssetRef } from "~/lib/stellar/types";
import { useTransaction } from "@/hooks/useTransaction";
import type { Transaction } from "@/hooks/useTransaction";
import { TRUST_MAX_FEE } from "@/lib/signingRule";
import { useSession } from "@/session";

const XLM: AssetRef = { code: "XLM", issuer: null };
const ACCOUNT_MS = 15000;

export const holdsUsdc = (account: Account) => balanceLine(account, USDC) !== null;
export const canAddUsdc = (account: Account) => spendable(account, XLM, 1) >= TRUST_MAX_FEE;

export function useAddUsdc(): Transaction<"usdc"> {
  const { network, wallet } = useSession();
  return useTransaction<"usdc">({
    network,
    wallet,
    onDone: wallet.account.reload,
    perform: async (job, owner, sign) => {
      const account = await loadAccount(network, owner, AbortSignal.timeout(ACCOUNT_MS));
      if (!account) return { step: "error", message: "This wallet has no funds yet." };
      if (holdsUsdc(account)) return { step: "error", message: "This wallet already holds USDC." };
      if (!canAddUsdc(account)) return { step: "error", message: "Send a little more XLM first." };
      const outcome = await submit(network, await sign(buildTrustXdr(network, account, USDC), { flow: "trust" }));
      if (outcome.status === "failed") return { step: "error", message: explain(outcome.codes) };
      if (outcome.status === "expired") return { step: "error", message: "It expired without going through. USDC was not added." };
      return { step: "done", job, hash: outcome.hash, received: null };
    }
  });
}
