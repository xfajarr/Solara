import { fromStroops, trimAmount } from "~/lib/stellar/amounts";
import { contractId } from "~/lib/stellar/buy";
import { loadPosition } from "~/lib/stellar/earn";
import type { Network, Source } from "~/lib/stellar/types";
import type { EarnVenue } from "~/lib/stellar/venues";
import { useRemote } from "@/hooks/useRemote";
import type { Remote } from "@/hooks/useRemote";

export type Deposit = { venue: EarnVenue; amount: string; exit: bigint };
export type Deposits = { found: Deposit[]; missed: boolean };

type Request = { network: Network; address: string | null; source: Source; venues: EarnVenue[] };

const POSITIONS_MS = 30000;

export function useDeposits({ network, address, source, venues }: Request): Remote<Deposits> {
  const key = address && venues.length ? [network.id, address, source.id, ...venues.map((venue) => venue.contract)].join("|") : null;
  return useRemote(key, async () => {
    const asset = contractId(network, source);
    const read = await Promise.allSettled(venues.map((venue) => loadPosition(network, address as string, venue, asset)));
    const found = read.flatMap((result, index): Deposit[] => {
      const position = result.status === "fulfilled" ? result.value : null;
      return position ? [{ venue: venues[index], amount: trimAmount(fromStroops(position.assets)), exit: position.exit }] : [];
    });
    return { found, missed: read.some((result) => result.status === "rejected") };
  }, { timeoutMs: POSITIONS_MS });
}
