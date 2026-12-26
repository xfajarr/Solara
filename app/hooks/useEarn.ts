import { useEffect, useState } from "react";
import { loadBuy } from "~/lib/orders/plan";
import { fromStroops, toStroops, trimAmount } from "~/lib/stellar/amounts";
import type { AssetRef, Network, Source } from "~/lib/stellar/types";
import type { EarnVenue } from "~/lib/stellar/venues";

export type EarnTarget = { venue: EarnVenue; direction: "in" | "out"; amount: string; exit?: bigint; rate: number | null };
export type EarnReview =
  | { step: "review" | "signing" | "sending"; target: EarnTarget }
  | { step: "done"; hash: string; target: EarnTarget }
  | { step: "error"; message: string };
export type Deposit = { venue: EarnVenue; amount: string; exit: bigint };

type DepositsRequest = { network: Network; address: string | null; source: Source; venues: EarnVenue[]; refreshKey: number };
type EarnRequest = { network: Network; address: string | null; source: Source; onSent: (hash: string) => void; onDone: (hash: string) => void };

const XLM: AssetRef = { code: "XLM", issuer: null };

const loadEarn = () => import("~/lib/stellar/earn");

export function useDeposits({ network, address, source, venues, refreshKey }: DepositsRequest): Deposit[] {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const contracts = venues.map((venue) => venue.contract).join(",");

  useEffect(() => {
    setDeposits([]);
    if (!address || !contracts) return;
    let cancelled = false;
    Promise.all([loadBuy(), loadEarn()])
      .then(([buy, earn]) => {
        const asset = buy.contractId(network, source);
        return Promise.all(venues.map((venue) => earn.loadPosition(network, address, venue, asset)
          .then((position) => (position ? { venue, amount: trimAmount(fromStroops(position.assets)), exit: position.exit } : null), () => null)));
      })
      .then((found) => { if (!cancelled) setDeposits(found.filter((deposit) => deposit !== null)); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [network, address, source, contracts, refreshKey]);

  return deposits;
}

export function useEarn({ network, address, source, onSent, onDone }: EarnRequest) {
  const [review, setReview] = useState<EarnReview | null>(null);

  const fail = (message: string) => setReview({ step: "error", message });

  const confirm = async () => {
    if (!review || review.step !== "review" || !address) return;
    const { target } = review;
    const paying = target.direction === "in";
    setReview({ step: "signing", target });
    try {
      const [buy, earn, wallet] = await Promise.all([loadBuy(), loadEarn(), import("~/lib/wallet.client")]);
      const walletNetwork = await wallet.walletPassphrase();
      if (walletNetwork && walletNetwork !== network.passphrase) return fail("Your wallet is on a different network. Switch it to " + network.label + " and try again.");
      const account = await buy.loadAccount(network, address);
      if (!account) return fail("This wallet has no funds on " + network.label + " yet.");

      const amount = paying ? toStroops(target.amount) : target.exit ?? 0n;
      const free = buy.spendable(account, source);
      if (paying && free < amount) return fail("You have " + trimAmount(fromStroops(free)) + " " + source.code + " available.");

      let built;
      try {
        built = await earn.prepareEarnMove({ network, address, venue: target.venue, asset: buy.contractId(network, source), amount, direction: target.direction });
      } catch (error) {
        if (error instanceof earn.EarnError) return fail(error.message);
        throw error;
      }
      const freeXlm = buy.spendable(account, XLM);
      if (freeXlm < built.fee + (paying && !source.issuer ? amount : 0n)) {
        return fail(paying && !source.issuer
          ? "You can deposit up to " + trimAmount(fromStroops(freeXlm > built.fee ? freeXlm - built.fee : 0n)) + " XLM. The rest is Stellar's minimum balance and the network fee."
          : "You need " + trimAmount(fromStroops(built.fee)) + " XLM free for the network fee.");
      }

      const signed = await wallet.sign(built.xdr, address, network.passphrase);
      if (!buy.isSameTransaction(network, built.xdr, signed)) throw new Error("Your wallet returned a different transaction than the one shown, so Solara did not send it");
      onSent(buy.transactionHash(network, signed));
      setReview({ step: "sending", target });
      const outcome = await earn.sendEarnMove(network, signed);
      if (outcome.status !== "success") return fail(outcome.status === "expired" ? "It expired without going through. Nothing was moved." : "The network rejected it. Nothing was moved.");
      setReview({ step: "done", hash: outcome.hash, target });
      onDone(outcome.hash);
    } catch (error) {
      const message = (error as { message?: string }).message || "";
      fail(/reject|denied|declin|cancel/i.test(message) ? "You cancelled in your wallet. Nothing was sent." : "Something went wrong before it was sent" + (message ? ": " + message : "") + ".");
    }
  };

  return { review, open: (target: EarnTarget) => setReview({ step: "review", target }), close: () => setReview(null), confirm };
}
