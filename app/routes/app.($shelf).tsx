import { useParams, useSearchParams } from "react-router";
import { useEffect, useReducer, useState } from "react";
import { AmountInput, QuickAmounts, SourcePick } from "~/components/Ask";
import { AssetMenu } from "~/components/AssetMenu";
import { Coin } from "~/components/Coin";
import { Facts } from "~/components/Facts";
import { Icon } from "~/components/Icon";
import { PriceBlock } from "~/components/PriceBlock";
import { PriceChart } from "~/components/PriceChart";
import { ReviewSheet } from "~/components/ReviewSheet";
import { SourceMenu } from "~/components/SourceMenu";
import { FaucetBanner } from "~/components/FaucetBanner";
import { Stage } from "~/components/Stage";
import { useIssuerPrices } from "~/hooks/useIssuerPrices";
import { useOffers } from "~/hooks/useOffers";
import { useOrder, usePlan } from "~/hooks/useOrder";
import { usePriceHistory } from "~/hooks/usePriceHistory";
import { REFERENCE_AMOUNT, useQuotes } from "~/hooks/useQuotes";
import type { Quotes } from "~/hooks/useQuotes";
import { formatClock, formatMoney, formatPercent, formatPrice, formatTokens, inWords, locale } from "~/lib/format";
import { priceImpact } from "~/lib/stellar/amounts";
import { bestRoute } from "~/lib/stellar/quotes";
import type { StockAccess } from "~/lib/settings.server";
import type { Asset, Plan, Source } from "~/lib/stellar/types";
import { useSession } from "~/session";

type Answer = {
  label: string;
  show: "amount" | "loading" | "words";
  words: string;
  rateLine: string;
  problem: boolean;
  handoff: { label: string; url: string } | null;
};

const IMPACT_NOTE = 0.02;
const IMPACT_STRONG = 0.1;
const ELSEWHERE_NOTE = 0.01;
const ANSWER: Answer = { label: "You'd get about", show: "words", words: "", rateLine: "", problem: false, handoff: null };
const NO_STOCKS: Record<Exclude<StockAccess, "open">, string> = {
  restricted: "Robinhood stock tokens cannot be offered in your country.",
  off: "Stock buying is not set up on this server."
};

type Market = { quotes: Quotes; hasRoute: boolean; searching: boolean; stocks: StockAccess };

function describe(selected: Asset | undefined, source: Source, amount: string | null, { quotes, hasRoute, searching, stocks }: Market): Answer {
  if (!selected) return { ...ANSWER, label: "Testnet is not set up", words: "No test token yet", rateLine: "Run pnpm testnet to create one." };
  if (selected.id === source.id) return { ...ANSWER, label: "Nothing to swap", words: "You already have " + selected.code };
  if (selected.access === "issuer") return { ...ANSWER, label: "Sold by the issuer only", words: selected.code, handoff: { label: "Go to the issuer", url: "https://" + selected.domain } };
  if (selected.access === "venue" && stocks !== "open") return { ...ANSWER, label: "Not offered here", words: selected.code + " stock token", rateLine: NO_STOCKS[stocks] };
  if (!amount) return { ...ANSWER, words: "—", rateLine: "Type an amount above zero.", problem: true };
  if (quotes.status === "error") return { ...ANSWER, words: "—", rateLine: "Couldn't reach the Stellar network. Tap refresh.", problem: true };
  if (quotes.status !== "ready" || (!hasRoute && searching)) return { ...ANSWER, show: "loading" };
  if (!hasRoute) return { ...ANSWER, label: "Not available at this amount", words: "No sellers right now", rateLine: "Try a smaller amount or pick something else." };
  return { ...ANSWER, show: "amount" };
}

function BuyActions({ target, plan, onBuy }: { target: Asset; plan: Plan | null; onBuy: () => void }) {
  const { testnet, wallet } = useSession();
  if (!wallet.address) return <button className="cta" type="button" onClick={wallet.connect}>Connect wallet to buy</button>;
  if (wallet.account === null) {
    return testnet
      ? <button className="cta" type="button" onClick={wallet.fund}>Get test XLM</button>
      : <p className="note">This wallet has no funds on Mainnet yet. Send it some XLM or USDC first.</p>;
  }
  if (!wallet.account) return null;
  const blocked = plan && plan.problems.length ? plan.problems[0] : "";
  return (
    <>
      <button className="cta" type="button" disabled={!plan || Boolean(blocked)} onClick={onBuy}>Buy {target.code}</button>
      {blocked && <p className="note">{blocked}</p>}
    </>
  );
}

export default function Buy() {
  const { config, network, testnet, catalog, selected, select, source, amount, amountTyped, wallet, announceActivity, logActivity } = useSession();
  const { shelf = "" } = useParams();
  const [params] = useSearchParams();
  const wanted = (params.get("want") || "").toLowerCase();
  const [refreshKey, refresh] = useReducer((key: number) => key + 1, 0);
  const [menu, setMenu] = useState<"want" | "source" | "chart" | null>(null);

  useEffect(() => {
    const pick = catalog.assets.find((asset) => asset.code.toLowerCase() === wanted) || catalog.assets.find((asset) => asset.shelf === shelf);
    if (pick) select(pick.id);
  }, [shelf, wanted, catalog, select]);

  const quotes = useQuotes({ horizon: network.horizon, amount, source, assets: catalog.assets, typed: amountTyped, refreshKey });
  const issuerPrices = useIssuerPrices(selected?.shelf === "bonds");

  const stock = selected?.access === "venue";
  const swappable = Boolean(selected && selected.id !== source.id && (stock ? config.stocks === "open" : selected.access === "quote"));
  const { offers, pending: searching } = useOffers({ enabled: swappable, network, source, target: selected, amount, refreshKey });
  const history = usePriceHistory({ horizon: network.horizon, asset: selected, source, resolution: "hour", enabled: swappable });
  const classic = selected && !stock ? quotes.routes.get(selected.id) || null : null;
  const route = bestRoute(classic, offers);
  const venue = route && route.offer ? route.offer.venue : null;
  const gain = route && venue === "xoxno" && classic ? route.out / classic.out - 1 : null;
  const elsewhere = route ? offers.find((offer) => offer.venue === "broker" && Number(offer.out) > route.out * (1 + ELSEWHERE_NOTE)) : undefined;
  const reference = selected && quotes.reference ? quotes.reference.get(selected.id) : null;
  const paid = Number(amount);
  const price = route ? paid / route.out : null;
  const impact = route && reference && paid > Number(REFERENCE_AMOUNT) ? priceImpact(paid, route.out, Number(REFERENCE_AMOUNT), reference.out) : null;
  const issuerPrice = selected && issuerPrices ? issuerPrices[selected.code] : undefined;
  const premium = issuerPrice && issuerPrice.currency === "USD" && source.dollar && price ? price / issuerPrice.price - 1 : null;

  const noSellers = swappable && Boolean(amount) && quotes.status === "ready" && !route && !searching;
  const offer = swappable && Boolean(amount) && quotes.status !== "error" && !noSellers;

  const plan = usePlan({ account: wallet.account, source, target: selected, amount, route: swappable ? route : null });
  const order = useOrder({ network, address: wallet.address, source, target: selected, amount, onSent: announceActivity, onDone: (hash) => { logActivity(hash); wallet.reload(); refresh(); } });

  const answer = describe(selected, source, amount, { quotes, hasRoute: Boolean(route), searching, stocks: config.stocks });
  const quoted = answer.show === "amount" && selected && route && price ? { route, price, text: formatTokens(route.out, source.dollar ? price : null, locale()) } : null;
  const each = !price ? null : !source.dollar ? formatTokens(price, null, locale()).text + " " + source.code : issuerPrice ? formatMoney(price, "USD", locale()) : formatPrice(price, locale()).text;

  return (
    <>
      <Stage labelledBy="buy-title">
        <h1 className="sr-only" id="buy-title">Buy real-world assets on Stellar</h1>

        <FaucetBanner />

        <form className="ask" noValidate onSubmit={(event) => { event.preventDefault(); refresh(); }}>
          <p className="ask__line">
            <span className="ask__word">I want</span>
            <button className="choice choice--pick choice--hero" type="button" aria-haspopup="dialog" aria-label={"I want " + (selected ? selected.want : "nothing yet") + ". Change"} onClick={() => setMenu("want")} disabled={!selected}>
              {selected && <Coin asset={selected} />}
              <span className="choice__text">{selected ? selected.want : "…"}</span>
              <Icon name="down" size={18} />
            </button>
          </p>
          <p className="ask__line">
            <label className="ask__word" htmlFor="amount">with</label>
            <AmountInput id="amount" />
            <SourcePick verb="Pay with" onClick={() => setMenu("source")} />
          </p>
          <QuickAmounts />
        </form>

        <div className="answer">
          <div className="answer__head">
            {selected && (
              <span className="answer__coin">
                {noSellers ? <img className="coin coin--art" src="/assets/img/no-route.webp" alt="" width={128} height={128} /> : <Coin asset={selected} />}
              </span>
            )}
            <div className="answer__main">
              <p className="answer__label">{answer.label}</p>
              {!quoted || !selected
                ? <p className={"answer__big" + (answer.show === "loading" ? " is-loading" : " answer__big--words")} aria-live="polite">{answer.words}</p>
                : selected.unit
                  ? <p className="answer__big answer__big--in answer__big--words" aria-live="polite">{inWords(selected, quoted.text.text)}</p>
                  : <p className="answer__big answer__big--in" aria-live="polite" aria-label={quoted.text.label ? quoted.text.label + " " + selected.code : undefined}>{quoted.text.text} <span className="answer__unit">{selected.code}</span></p>}
              {answer.rateLine && <p className={"answer__rate" + (answer.problem ? " answer__rate--problem" : "")}>{answer.rateLine}</p>}
            </div>
          </div>

          {selected && (
            <div className="answer__foot">
              {testnet
                ? <span className="trust"><Icon name="verified" size={18} /><span>Test token, play money</span></span>
                : <a className="trust trust--link" href={"https://" + selected.domain} target="_blank" rel="noopener"><Icon name="verified" size={18} /><span>Issued by {selected.domain.replace(/^www\./, "")}</span><Icon name="out" size={14} /></a>}
              {swappable && <button className="refresh" type="button" onClick={refresh}>Refresh</button>}
            </div>
          )}

          {quoted && selected && each && (
            <PriceBlock
              asset={selected} route={quoted.route} each={each} issuerPrice={issuerPrice} premium={premium} gain={gain}
              at={quotes.at ? formatClock(quotes.at, locale()) : null} points={history.points} onChart={() => setMenu("chart")}
            />
          )}

          {quoted && selected && elsewhere && (
            <p className="hint hint--fair">Stellar Broker quotes {formatTokens(Number(elsewhere.out), null, locale()).text} {selected.code} for this amount. Solara cannot buy through it yet.</p>
          )}

          {quoted && impact !== null && impact >= IMPACT_NOTE && (
            <p className={"note" + (impact >= IMPACT_STRONG ? " note--strong" : "")}>Heads up: at this size the price is {formatPercent(impact * 100, locale())} worse than for a small amount. Try less.</p>
          )}

          {answer.handoff && <a className="cta" href={answer.handoff.url} target="_blank" rel="noopener">{answer.handoff.label}<Icon name="out" size={18} /></a>}

          {offer && selected && <BuyActions target={selected} plan={plan} onBuy={() => plan && route && order.open(route, plan)} />}
          {wallet.note && <p className="note" role="status">{wallet.note}</p>}
          {!wallet.address && !testnet && <button className="link" type="button" onClick={wallet.startTrial}>Try it on testnet with play money</button>}

          {selected && (
            <details className="more">
              <summary>About {selected.code}</summary>
              <p className="answer__about">{selected.about}</p>
              <Facts asset={selected} network={network} route={quoted ? quoted.route : null} each={each} issuerPrice={issuerPrice} />
            </details>
          )}
        </div>
      </Stage>

      {menu === "want" && <AssetMenu quotes={quotes} onClose={() => setMenu(null)} />}
      {menu === "source" && <SourceMenu title="Pay with" onClose={() => setMenu(null)} />}
      {menu === "chart" && selected && <PriceChart asset={selected} source={source} price={quoted ? quoted.price : null} hourly={history} issuerPrice={issuerPrice} onClose={() => setMenu(null)} />}
      {order.review && selected && <ReviewSheet review={order.review} target={selected} impact={impact} onConfirm={order.confirm} onClose={order.close} />}
    </>
  );
}
