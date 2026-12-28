import { Icon } from "~/components/Icon";
import type { IconName } from "~/components/Icon";
import { Sheet, SheetHead } from "~/components/Sheet";
import type { EarnReview, EarnTarget } from "~/hooks/useEarn";
import { formatPercent, formatTokens, locale } from "~/lib/format";
import { useSession } from "~/session";

type Open = Extract<EarnReview, { step: "review" | "signing" | "sending" }>;
type Term = { icon: IconName; text: string };
type EarnSheetProps = { review: EarnReview; onConfirm: () => void; onClose: () => void };

const MAX_FEE_XLM = "0.5";

function termsFor({ venue, direction, rate }: EarnTarget, code: string, testnet: boolean): { shown: Term[]; rest: Term[] } {
  const fee: Term = { icon: "fee", text: "Network fee: " + MAX_FEE_XLM + " XLM at most, usually far less." };
  if (direction === "out") return { shown: [{ icon: "shield", text: "Everything you have there, with what it earned, comes back to your own wallet." }], rest: [fee] };
  const pool = venue.kind === "pool";
  const yearly = rate === null ? "" : formatPercent(rate, locale()) + " a year";
  const how: Term = { icon: "verified", text: pool ? "Your " + code + " is lent to borrowers in this pool." : "Run by " + venue.place + ", which places most deposits elsewhere to earn." };
  const pays: Term = { icon: "verified", text: pool ? "Earns " + yearly + " right now. The rate moves with demand." : "Aims for " + yearly + ". That is a target, not a promise." };
  return {
    shown: [yearly ? pays : how, ...(testnet ? [] : [{ icon: "lock" as const, text: "You can lose money. Solara does not run or insure this pool." }])],
    rest: [
      ...(yearly ? [how] : []),
      { icon: "clock", text: pool ? "You can withdraw any time, as long as the pool has enough that is not lent out." : "Withdrawals are paid from what is left in the vault, so a large one can wait." },
      { icon: "shield", text: "Before you sign, Solara checks that this can only move this amount of " + code + " into this pool." },
      fee
    ]
  };
}

function confirmLabel(step: Open["step"], trial: boolean, paying: boolean) {
  if (step === "review") return trial ? "Confirm with play money" : "Confirm in wallet";
  if (step === "signing") return trial ? "Signing…" : "Waiting for your wallet…";
  return paying ? "Depositing…" : "Withdrawing…";
}

function EarnCheck({ review, onConfirm, onClose }: { review: Open; onConfirm: () => void; onClose: () => void }) {
  const { source, testnet, wallet } = useSession();
  const { target } = review;
  const paying = target.direction === "in";
  const amount = formatTokens(Number(target.amount), null, locale()).text + " " + source.code;
  const terms = termsFor(target, source.code, testnet);
  const lines = (list: Term[]) => <ul className="terms">{list.map((term) => <li key={term.text}><Icon name={term.icon} size={22} /><span>{term.text}</span></li>)}</ul>;
  return (
    <>
      <SheetHead id="earn-sheet-title" title={paying ? "Check your deposit" : "Check your withdrawal"} onClose={review.step === "review" ? onClose : undefined} />
      <div className="order">
        <p className="order__label">{paying ? "You deposit" : "You withdraw about"}</p>
        <p className="order__big">{amount}</p>
        <p className="order__arrow"><span><Icon name="arrowDown" size={18} /></span></p>
        <p className="order__label">{paying ? "Into" : "From"}</p>
        <p className="order__big">{target.venue.place}, {target.venue.name}</p>
      </div>
      {lines(terms.shown)}
      <details className="more more--terms">
        <summary>Details</summary>
        {lines(terms.rest)}
      </details>
      <button className="cta" type="button" disabled={review.step !== "review"} onClick={onConfirm}>{confirmLabel(review.step, wallet.trial, paying)}</button>
      <p className="hint hint--lock"><Icon name="lock" size={18} /><span>{wallet.trial ? "Play money on Stellar testnet. Nothing real is spent." : "Solara never sees your keys. Your wallet shows the same transaction before you sign."}</span></p>
    </>
  );
}

export function EarnSheet({ review, onConfirm, onClose }: EarnSheetProps) {
  const { source, network } = useSession();
  const busy = review.step === "signing" || review.step === "sending";
  return (
    <Sheet onClose={onClose} locked={busy} labelledBy="earn-sheet-title" className="review">
      {review.step === "done" ? (
        <div className="done">
          <span className="done__badge"><Icon name="verified" size={84} /></span>
          <h2 className="done__title" id="earn-sheet-title">{review.target.direction === "in" ? "Your deposit is in" : "Your money is back"}</h2>
          <p className="done__text">
            {review.target.direction === "in"
              ? formatTokens(Number(review.target.amount), null, locale()).text + " " + source.code + " now earns in " + review.target.venue.place + ", " + review.target.venue.name + "."
              : "It is in your wallet again, with what it earned."}
          </p>
          <button className="cta" type="button" onClick={onClose}>Done</button>
          <a className="ghost" href={network.explorer + "/tx/" + review.hash} target="_blank" rel="noopener">See the receipt on Stellar Expert<Icon name="out" size={18} /></a>
        </div>
      ) : review.step === "error" ? (
        <>
          <SheetHead id="earn-sheet-title" title="Not completed" onClose={onClose} />
          <p className="note note--strong">{review.message}</p>
          <button className="cta" type="button" onClick={onClose}>Back</button>
        </>
      ) : (
        <EarnCheck review={review} onConfirm={onConfirm} onClose={onClose} />
      )}
    </Sheet>
  );
}
