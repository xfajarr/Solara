import { useState } from "react";
import { Icon } from "~/components/Icon";
import { Sheet, SheetHead } from "~/components/Sheet";
import type { Review } from "~/hooks/useOrder";
import { formatPercent, formatTokens, inWords, locale } from "~/lib/format";
import { trimAmount } from "~/lib/stellar/amounts";
import type { Asset } from "~/lib/stellar/types";
import { useSession } from "~/session";

type Open = Extract<Review, { quote: unknown }>;
type Done = Extract<Review, { step: "done" }>;
export type Compared = { name: string; out: number; usable: boolean; used: boolean };
type ReviewSheetProps = { review: Review; target: Asset; impact: number | null; compared: Compared[]; onConfirm: () => void; onClose: () => void };

const STRONG_IMPACT = 0.1;
const RESTRICTED_COUNTRIES = "https://docs.robinhood.com/rhj/restricted-jurisdictions";

const amountOf = (asset: Asset, raw: string) => inWords(asset, formatTokens(Number(raw), null, locale()).text);

function confirmLabel(step: Open["step"], trial: boolean, code: string) {
  if (step === "review") return trial ? "Confirm with play money" : "Confirm in wallet";
  if (step === "signing") return trial ? "Signing…" : "Waiting for your wallet…";
  if (step === "filling") return "Waiting for your " + code + "…";
  return "Sending to Stellar…";
}

function PriceSearch({ compared, code }: { compared: Compared[]; code: string }) {
  const ranked = [...compared].sort((a, b) => b.out - a.out);
  const highest = ranked.find((place) => place.usable);
  const best = ranked.find((place) => place.used) ?? highest;
  if (ranked.length < 2) return null;
  return (
    <div className="compare">
      <p className="order__label">How we got your price</p>
      <ul>
        {ranked.map((place) => (
          <li key={place.name} className={place === best ? "is-best" : undefined}>
            <span>{place.name}{!place.usable && <small>Solara cannot buy here yet</small>}</span>
            <strong>{formatTokens(place.out, null, locale()).text} {code}</strong>
            {place === best && <em>{best === highest ? "Best" : "Best after fees"}</em>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function OrderCheck({ review, target, impact, compared, onConfirm, onClose }: Omit<ReviewSheetProps, "review"> & { review: Open }) {
  const { amount, source, network, wallet } = useSession();
  const venue = review.quote.offer ? review.quote.offer.venue : null;
  const stock = venue === "sodax";
  const paying = amount + " " + source.code;
  const [eligible, setEligible] = useState(false);
  return (
    <>
      <SheetHead id="review-title" title="Check your order" onClose={review.step === "review" ? onClose : undefined} />
      {review.notice && <p className="note">{review.notice}</p>}
      <div className="order">
        <p className="order__label">You pay</p>
        <p className="order__big">{paying}</p>
        <p className="order__arrow"><span><Icon name="arrowDown" size={18} /></span></p>
        <p className="order__label">You get about</p>
        <p className="order__big">{amountOf(target, review.quote.raw)}</p>
      </div>
      <ul className="terms">
        <li><Icon name="shield" size={22} /><span>{stock ? target.code + " arrives a few minutes after you pay. " : ""}At least <span className="num">{trimAmount(review.plan.destMin)}</span> {target.code}, or {stock ? "SODAX sends your " + paying + " back" : "the order cancels itself"}.</span></li>
      </ul>
      <details className="more more--terms">
        <summary>{compared.length > 1 ? "Details, " + compared.length + " prices compared" : "Details"}</summary>
        <PriceSearch compared={compared} code={target.code} />
        <ul className="terms">
          {venue === "xoxno" && <li><Icon name="verified" size={22} /><span>Bought on {review.quote.hops.join(" and ")} through the XOXNO router. Before you sign, Solara checks that it can only spend your {paying}.</span></li>}
          {stock && <li><Icon name="verified" size={22} /><span>Filled by SODAX on Robinhood Chain, which charges up to 0.1%. Before you sign, Solara checks that the order can only spend your {paying} and delivers to your own wallet.</span></li>}
          {review.plan.needsTrustline && <li><Icon name="holdings" size={22} /><span>First time buying {target.code}: Stellar sets aside 0.5 XLM in your wallet to hold it.{stock ? " Your wallet asks twice, first to add " + target.code + " and then to pay." : ""}</span></li>}
          <li><Icon name="fee" size={22} /><span>Network fee: {review.plan.maxFee} XLM at most.</span></li>
          <li><Icon name="clock" size={22} /><span>On {network.label}. {stock ? "The order expires if nobody fills it at that price." : "The order expires after 3 minutes if it does not go through."}</span></li>
        </ul>
      </details>
      {stock && (
        <label className="agree">
          <input type="checkbox" checked={eligible} disabled={review.step !== "review"} onChange={(event) => setEligible(event.target.checked)} />
          <span>I am not a US person and I am not in a <a href={RESTRICTED_COUNTRIES} target="_blank" rel="noopener">country where Robinhood stock tokens are restricted</a>. {target.code} here is a Robinhood stock token, not the share itself.</span>
        </label>
      )}
      {impact !== null && impact >= STRONG_IMPACT && <p className="note note--strong">This size gets a price {formatPercent(impact * 100, locale())} worse than a small order.</p>}
      <button className="cta" type="button" disabled={review.step !== "review" || (stock && !eligible)} onClick={onConfirm}>{review.step !== "review" && <span className="spinner" aria-hidden="true" />}{confirmLabel(review.step, wallet.trial, target.code)}</button>
      <p className="hint hint--lock"><Icon name="lock" size={18} /><span>{wallet.trial ? "Play money on Stellar testnet. Nothing real is spent." : "Solara never sees your keys. Your wallet shows the same order before you sign."}</span></p>
    </>
  );
}

function OrderDone({ review, target, onClose }: { review: Done; target: Asset; onClose: () => void }) {
  const { amount, source, network } = useSession();
  return (
    <div className="done">
      <span className="done__badge"><Icon name="verified" size={84} /></span>
      <h2 className="done__title" id="review-title">Your order went through</h2>
      {review.received && <p className="done__text">You received {amountOf(target, review.received)}.</p>}
      <dl className="receipt">
        <div><dt>Paid</dt><dd>{amount} {source.code}</dd></div>
        {review.received && <div><dt>Received</dt><dd>{trimAmount(review.received)} {target.code}</dd></div>}
        <div><dt>Network</dt><dd>{network.label}</dd></div>
      </dl>
      <button className="cta" type="button" onClick={onClose}>Buy something else</button>
      <a className="ghost" href={network.explorer + "/tx/" + review.hash} target="_blank" rel="noopener">See the receipt on Stellar Expert<Icon name="out" size={18} /></a>
    </div>
  );
}

export function ReviewSheet({ review, target, impact, compared, onConfirm, onClose }: ReviewSheetProps) {
  const busy = review.step === "signing" || review.step === "sending" || review.step === "filling";
  return (
    <Sheet onClose={onClose} locked={busy} labelledBy="review-title" className="review">
      {review.step === "done" ? (
        <OrderDone review={review} target={target} onClose={onClose} />
      ) : review.step === "error" ? (
        <>
          <SheetHead id="review-title" title="Order not completed" onClose={onClose} />
          <p className="note note--strong">{review.message}</p>
          <button className="cta" type="button" onClick={onClose}>Back</button>
        </>
      ) : (
        <OrderCheck review={review} target={target} impact={impact} compared={compared} onConfirm={onConfirm} onClose={onClose} />
      )}
    </Sheet>
  );
}
