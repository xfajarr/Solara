import { fromStroops, toStroops, trimAmount } from "~/lib/stellar/amounts";
import { contractId, loadAccount, spendable } from "~/lib/stellar/buy";
import { EarnError, loadPosition, prepareEarnMove, sendEarnMove } from "~/lib/stellar/earn";
import type { EarnPosition } from "~/lib/stellar/earn";
import type { AssetRef, Network, Source } from "~/lib/stellar/types";
import type { EarnVenue } from "~/lib/stellar/venues";
import { useRemote } from "@/hooks/useRemote";
import type { Remote } from "@/hooks/useRemote";
import { useTransaction } from "@/hooks/useTransaction";
import type { Ending, Transaction } from "@/hooks/useTransaction";

export type EarnJob = { venue: EarnVenue; source: Source } & ({ direction: "in"; amount: string } | { direction: "out"; amount: string; exit: bigint });

type Request = { network: Network; address: string | null; onDone: () => void };

const XLM: AssetRef = { code: "XLM", issuer: null };
const ACCOUNT_MS = 15000;
const POSITION_MS = 25000;

const shown = (stroops: bigint) => trimAmount(fromStroops(stroops > 0n ? stroops : 0n));
const failed = (message: string): Ending<EarnJob> => ({ step: "error", message });

export function useDeposit(network: Network, address: string | null, source: Source, venue: EarnVenue | null): Remote<EarnPosition | null> {
  const key = address && venue ? [network.id, address, source.id, venue.contract].join("|") : null;
  return useRemote(key, () => loadPosition(network, address as string, venue as EarnVenue, contractId(network, source)), { timeoutMs: POSITION_MS });
}

export function useEarn({ network, address, onDone }: Request): Transaction<EarnJob> {
  return useTransaction<EarnJob>({
    network,
    address,
    onDone,
    perform: async (job, owner, sign) => {
      const { venue, source, direction } = job;
      const account = await loadAccount(network, owner, AbortSignal.timeout(ACCOUNT_MS));
      if (!account) return failed("This wallet has no funds yet.");

      const amount = job.direction === "in" ? toStroops(job.amount) : job.exit;
      const free = spendable(account, source);
      if (direction === "in" && free < amount) return failed("You have " + shown(free) + " " + source.code + " available.");

      try {
        const built = await prepareEarnMove({ network, address: owner, venue, asset: contractId(network, source), amount, direction });
        const freeXlm = spendable(account, XLM);
        const payingXlm = direction === "in" && !source.issuer;
        if (freeXlm < built.fee + (payingXlm ? amount : 0n)) {
          return failed(payingXlm ? "You can deposit up to " + shown(freeXlm - built.fee) + " XLM." : "You need " + shown(built.fee) + " XLM free for the network fee.");
        }
        const outcome = await sendEarnMove(network, await sign(built.xdr));
        if (outcome.status === "expired") return failed("It expired without going through. Nothing was moved.");
        if (outcome.status === "failed") return failed("The network rejected it. Nothing was moved.");
        return { step: "done", job, hash: outcome.hash, received: null };
      } catch (error) {
        if (error instanceof EarnError) return failed(error.message);
        throw error;
      }
    }
  });
}
