import { Link } from "react-router";
import { Coin, PlaceCoin, SourceCoin, UnknownCoin } from "~/components/Coin";
import { Change, assetPath } from "~/components/Explore";
import { Spark } from "~/components/Spark";
import { useDeposits } from "~/hooks/useEarn";
import { capitalized, formatDollars, formatTokens, locale } from "~/lib/format";
import { marketId } from "~/lib/markets";
import type { Market } from "~/lib/markets";
import type { Asset, Source } from "~/lib/stellar/types";
import { TEST_VENUE, venuesFor } from "~/lib/stellar/venues";
import { useSession } from "~/session";

export type Holding = { key: string; code: string; issuer: string | null; amount: number; asset?: Asset; source?: Source };
type Priced = { amount: number; market: Market | undefined };

const DAYS = 8;
const EARNING_WITH = ["USDC", "XLM"];

const worth = ({ amount, market }: Priced) => (market && market.price !== null ? amount * market.price : null);

function seriesOf(positions: Priced[]) {
  return Array.from({ length: DAYS }, (unused, day) => ({
    time: day,
    value: positions.reduce((sum, { amount, market }) => {
      if (!market || market.price === null) return sum;
      const prices = market.spark;
      return sum + amount * (prices.length ? prices[Math.max(prices.length - DAYS + day, 0)] : market.price);
    }, 0)
  }));
}

export function Portfolio({ holdings, brief = false }: { holdings: Holding[]; brief?: boolean }) {
  const { catalog, network, testnet, markets, wallet, activityKey } = useSession();
  const [dollars, lumens] = EARNING_WITH.map((code) => catalog.sources.find((source) => source.code === code));
  const venuesOf = (code: string) => (testnet ? (code === "XLM" ? [TEST_VENUE] : []) : venuesFor(code));
  const inDollars = useDeposits({ network, address: dollars ? wallet.address : null, source: dollars || catalog.sources[0], venues: venuesOf("USDC"), refreshKey: activityKey });
  const inLumens = useDeposits({ network, address: lumens ? wallet.address : null, source: lumens || catalog.sources[0], venues: venuesOf("XLM"), refreshKey: activityKey });
  const earning = [...inDollars.map((deposit) => ({ deposit, source: dollars as Source })), ...inLumens.map((deposit) => ({ deposit, source: lumens as Source }))];

  const marketOf = (ref: { code: string; issuer: string | null }) => markets?.get(marketId(ref));
  const positions: Priced[] = [
    ...holdings.map((holding) => ({ amount: holding.amount, market: marketOf(holding) })),
    ...earning.map(({ deposit, source }) => ({ amount: Number(deposit.amount), market: marketOf(source) }))
  ];
  const total = positions.reduce((sum, position) => sum + (worth(position) ?? 0), 0);
  const unpriced = positions.filter((position) => position.amount > 0 && worth(position) === null).length;
  const series = seriesOf(positions);
  const change = series[0].value > 0 ? total / series[0].value - 1 : null;
  const money = (value: number | null) => (value === null ? "—" : formatDollars(value, locale()));

  if (brief && (!wallet.address || testnet)) return null;
  if (!wallet.address) {
    return (
      <>
        <h1 className="title" id="holdings-title">Your portfolio</h1>
        <p className="hint">Connect a wallet to see what you hold and what it is worth.</p>
        <button className="cta cta--gap" type="button" onClick={wallet.connect}>Connect wallet</button>
      </>
    );
  }

  return (
    <>
      {!brief && <h1 className="sr-only" id="holdings-title">Your portfolio</h1>}
      <section className="panel folio" aria-label="Total value">
        <p className="order__label">What you hold is worth</p>
        <p className="folio__total" aria-live="polite">{markets || testnet ? money(testnet ? null : total) : "…"}</p>
        {change !== null && <p className="folio__change"><Change value={change} /><span>this week, for what you hold now</span></p>}
        {total > 0 && <div className={change !== null && change < 0 ? "trend trend--down folio__chart" : "trend folio__chart"}><Spark points={series} /></div>}
        <div className="folio__actions">
          <Link className="ghost" to="/app">Buy</Link>
          <Link className="ghost" to="/app/earn">Earn</Link>
        </div>
      </section>
      {brief ? null : <>

      {wallet.account === null && <p className="hint" role="status">This wallet has no funds on this network yet.</p>}
      {holdings.length > 0 && (
        <>
          <h2 className="subhead">In your wallet</h2>
          <ul className="list">
            {holdings.map((holding) => {
              const market = marketOf(holding);
              const inner = (
                <>
                  {holding.source ? <SourceCoin source={holding.source} /> : holding.asset ? <Coin asset={holding.asset} /> : <UnknownCoin code={holding.code} />}
                  <span className="option__names">
                    <strong>{holding.source ? holding.source.label : holding.asset ? capitalized(holding.asset.want) : holding.code}</strong>
                    <small>{formatTokens(holding.amount, null, locale()).text} {holding.code}</small>
                  </span>
                  <span className="option__value option__value--stack"><strong>{money(worth({ amount: holding.amount, market }))}</strong><Change value={market?.change7d} /></span>
                </>
              );
              return <li key={holding.key}>{holding.asset ? <Link className="option" to={assetPath(holding.asset)}>{inner}</Link> : <span className="option">{inner}</span>}</li>;
            })}
          </ul>
        </>
      )}
      {earning.length > 0 && (
        <>
          <h2 className="subhead">Earning</h2>
          <ul className="list">
            {earning.map(({ deposit, source }) => (
              <li key={deposit.venue.contract + source.code}>
                <Link className="option" to="/app/earn">
                  <PlaceCoin place={deposit.venue.place} source={source} />
                  <span className="option__names"><strong>{source.code} on {deposit.venue.place}</strong><small>{deposit.venue.name}</small></span>
                  <span className="option__value option__value--stack">
                    <strong>{money(worth({ amount: Number(deposit.amount), market: marketOf(source) }))}</strong>
                    <small>{formatTokens(Number(deposit.amount), null, locale()).text} {source.code}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {unpriced > 0 && !testnet && <p className="hint hint--center hint--source">{unpriced === 1 ? "One holding has" : unpriced + " holdings have"} no price on the Stellar exchange this week and {unpriced === 1 ? "is" : "are"} left out of the total.</p>}
      {testnet && <p className="hint hint--center hint--source">Test tokens have no dollar value.</p>}
      </>}
    </>
  );
}
