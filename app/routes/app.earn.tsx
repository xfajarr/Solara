import { Link } from "react-router";
import { useMemo, useState } from "react";
import { AmountInput, SourcePick } from "~/components/Ask";
import { Coin, PlaceCoin, SourceCoin } from "~/components/Coin";
import { EarnSheet } from "~/components/EarnSheet";
import { EstimateSheet } from "~/components/EstimateSheet";
import { FaucetBanner } from "~/components/FaucetBanner";
import { Icon } from "~/components/Icon";
import { SourceMenu } from "~/components/SourceMenu";
import { Stage } from "~/components/Stage";
import { useDeposits, useEarn } from "~/hooks/useEarn";
import { useYields } from "~/hooks/useYields";
import { capitalized, formatClock, formatEarned, formatPercent, formatTokens, formatUsd, locale } from "~/lib/format";
import type { Asset } from "~/lib/stellar/types";
import { TEST_VENUE, venueFor } from "~/lib/stellar/venues";
import type { EarnVenue } from "~/lib/stellar/venues";
import type { Pool } from "~/lib/yields.server";
import { useSession } from "~/session";

const LARGE_POOL_USD = 1e6;
const MIN_APY = 0.01;
const PROJECT_NAMES: Record<string, string> = {
  "blend-pools-v2": "Blend", "gami-labs": "Gami Labs", "ondo-yield-assets": "Ondo",
  "curve-dex": "Curve", defindex: "DeFindex", "blnt-v3": "BLNT", "xoxno-lending": "XOXNO"
};

const TEST_POOLS: Pool[] = [{ pool: "testnet", project: "blend-pools-v2", symbol: "XLM", poolMeta: TEST_VENUE.name, apy: null, apyReward: null, apyMean30d: null, tvlUsd: null, exposure: "single" }];

const placeOf = (pool: Pool) => PROJECT_NAMES[pool.project] || pool.project;
const poolPage = (pool: Pool) => "https://defillama.com/yields/pool/" + pool.pool;
const buyLink = (asset: Asset) => "/app?want=" + asset.code;

const paysOn = (pool: Pool, held: string) => pool.symbol === held || pool.symbol === "EARN" + held || (held === "USDC" && pool.symbol === "USDY");

function headline(failed: boolean, loaded: boolean, best: Pool | null, amount: string | null, testnet: boolean) {
  if (testnet) return "Practice pool, play money";
  if (failed) return "Rates could not be loaded";
  if (!loaded) return "Looking for the best rate";
  if (!best) return "Nothing large enough yet";
  return amount ? "You could earn about" : "Best rate right now";
}

export default function Earn() {
  const { source, catalog, amount, setAmountText, testnet, network, wallet, announceActivity, logActivity } = useSession();
  const feed = useYields();
  const [picking, setPicking] = useState(false);
  const [moves, setMoves] = useState(0);
  const [estimating, setEstimating] = useState(false);
  const held = source.code;
  const pools = testnet ? TEST_POOLS : feed.pools;
  const failed = !testnet && feed.failed;
  const at = testnet ? null : feed.at;
  const venueOf = (pool: Pool) => (testnet ? TEST_VENUE : venueFor(pool));

  const paying = useMemo(() => (pools || []).filter((pool) => pool.exposure !== "multi" && paysOn(pool, held)), [pools, held]);
  const options = useMemo(() => paying
    .filter((pool) => testnet || (pool.apy ?? 0) >= MIN_APY)
    .sort((a, b) => (b.apy ?? -Infinity) - (a.apy ?? -Infinity)), [paying, testnet]);
  const large = options.filter((pool) => testnet || (pool.tvlUsd ?? 0) >= LARGE_POOL_USD);
  const small = options.filter((pool) => !large.includes(pool));
  const best = large.find((pool) => venueOf(pool)?.kind !== "vault") || large[0] || null;
  const others = large.filter((pool) => pool !== best);

  const venues = paying.map(venueOf).filter((venue, index, all): venue is EarnVenue => venue !== null && all.findIndex((other) => other?.contract === venue.contract) === index);
  const deposits = useDeposits({ network, address: wallet.address, source, venues, refreshKey: moves });
  const earn = useEarn({ network, address: wallet.address, source, onSent: announceActivity, onDone: (hash) => { logActivity(hash); wallet.reload(); setMoves((count) => count + 1); } });
  const deposit = (pool: Pool, venue: EarnVenue, sum = amount) => {
    if (!wallet.address) return wallet.connect();
    if (sum) earn.open({ venue, direction: "in", amount: sum, rate: pool.apy });
  };

  const buyable = (pool: Pool) => (pool.symbol === held ? null : catalog.assets.find((asset) => asset.code === pool.symbol && asset.access === "quote") || null);
  const rate = (pool: Pool) => formatPercent(pool.apy, locale());
  const inside = (pool: Pool) => formatUsd(pool.tvlUsd, locale()) + " inside";
  const earned = (pool: Pool) => (amount && pool.apy !== null ? formatEarned(Number(amount) * pool.apy / 100, source, locale()) : rate(pool));

  const row = (pool: Pool) => {
    const asset = buyable(pool);
    const venue = asset ? null : venueOf(pool);
    const inner = (
      <>
        {asset ? <Coin asset={asset} /> : <PlaceCoin place={placeOf(pool)} source={source} />}
        <span className="option__names">
          <strong>{asset ? capitalized(asset.want) : held + " on " + placeOf(pool)}</strong>
          <small>{[inside(pool), asset ? pool.symbol + " by " + placeOf(pool) : pool.poolMeta].filter(Boolean).join(", ")}</small>
        </span>
        <span className="option__value option__value--stack"><strong>{earned(pool)}</strong><small>{rate(pool)} {venue?.kind === "vault" ? "target" : "a year"}</small></span>
        {asset ? <span className="tag">Buy</span> : venue ? <span className="tag">Deposit</span> : <Icon name="out" size={18} />}
      </>
    );
    return (
      <li key={pool.pool}>
        {asset
          ? <Link className="option" to={buyLink(asset)}>{inner}</Link>
          : venue
            ? <button type="button" className="option" onClick={() => deposit(pool, venue)}>{inner}</button>
            : <a className="option" href={poolPage(pool)} target="_blank" rel="noopener">{inner}</a>}
      </li>
    );
  };

  const bestAsset = best ? buyable(best) : null;
  const bestVenue = best && !bestAsset ? venueOf(best) : null;

  return (
    <>
      <Stage labelledBy="earn-title">
        <h1 className="sr-only" id="earn-title">Earn on what you hold</h1>
        <FaucetBanner />

        <form className="ask" noValidate onSubmit={(event) => event.preventDefault()}>
          <p className="ask__line">
            <label className="ask__word" htmlFor="held">I hold</label>
            <AmountInput id="held" />
            <SourcePick verb="I hold" onClick={() => setPicking(true)} />
          </p>
        </form>

        <div className="answer">
          <div className="answer__head">
            <span className="answer__coin">{bestAsset ? <Coin asset={bestAsset} /> : best ? <PlaceCoin place={placeOf(best)} source={source} /> : <SourceCoin source={source} />}</span>
            <div className="answer__main">
              <p className="answer__label">{headline(failed, Boolean(pools), best, amount, testnet)}</p>
              {failed
                ? <p className="answer__big answer__big--words">—</p>
                : !pools
                  ? <p className="answer__big is-loading" aria-live="polite" />
                  : <p className="answer__big answer__big--in answer__big--words" aria-live="polite">{testnet ? (best ? "Deposit test " + held + " on Blend" : "No practice pool for " + held) : best ? earned(best) + " a year" : "No " + held + " pool holds over $1M"}</p>}
              {!amount && !failed && <p className="answer__rate answer__rate--problem">Type an amount above zero.</p>}
            </div>
          </div>
          {best && !failed && (
            <>
              <div className="answer__foot">
                <span className="trust"><Icon name="verified" size={18} /><span>{testnet ? "A practice pool on Stellar testnet. Deposit, then withdraw, with play money." : rate(best) + " a year " + (bestAsset ? "as " + bestAsset.want : bestVenue?.kind === "vault" ? "is the target of the " + placeOf(best) + " vault" : "in the " + placeOf(best) + " pool") + ". " + inside(best) + (best.apyMean30d ? ", " + formatPercent(best.apyMean30d, locale()) + " on average over 30 days" : "") + "."}</span></span>
              </div>
              {(best.apyReward ?? 0) > 0 && <p className="note">Part of this rate is paid in reward tokens, not in {held}.</p>}
              {bestAsset
                ? <Link className="cta" to={buyLink(bestAsset)}>Buy {bestAsset.want}</Link>
                : bestVenue
                  ? <button className="cta" type="button" disabled={Boolean(wallet.address) && !amount} onClick={() => deposit(best, bestVenue)}>{wallet.address ? "Deposit " + (amount || "") + " " + held : "Connect wallet to deposit"}</button>
                  : <a className="cta" href={poolPage(best)} target="_blank" rel="noopener">See this pool<Icon name="out" size={18} /></a>}
              {!bestAsset && !bestVenue && <p className="hint hint--center">Solara cannot deposit into this pool yet. This opens its page on DeFiLlama.</p>}
              {best.apy !== null && <button className="ghost" type="button" onClick={() => setEstimating(true)}><Icon name="stocks" size={18} />Estimate earnings</button>}
            </>
          )}
          {failed && <button className="cta" type="button" onClick={feed.retry}>Try again</button>}
        </div>

        {deposits.length > 0 && (
          <>
            <h2 className="subhead">Your {held} deposits</h2>
            <ul className="list">
              {deposits.map((item) => (
                <li key={item.venue.contract} className="option">
                  <PlaceCoin place={item.venue.place} source={source} />
                  <span className="option__names"><strong>{held} on {item.venue.place}</strong><small>{item.venue.name}</small></span>
                  <span className="option__value">{formatTokens(Number(item.amount), null, locale()).text}</span>
                  <button className="mini" type="button" onClick={() => earn.open({ venue: item.venue, direction: "out", amount: item.amount, exit: item.exit, rate: null })}>Withdraw</button>
                </li>
              ))}
            </ul>
          </>
        )}

        {others.length > 0 && (
          <>
            <h2 className="subhead">Other ways to earn on {held}</h2>
            <ul className="list">{others.map(row)}</ul>
          </>
        )}
        {small.length > 0 && best && (
          <details className="more more--pools">
            <summary>Smaller pools ({small.length})</summary>
            <ul className="list">{small.map(row)}</ul>
          </details>
        )}
        {small.length > 0 && !best && (
          <>
            <h2 className="subhead">Smaller pools, each under $1M</h2>
            <ul className="list">{small.map(row)}</ul>
          </>
        )}
        {at && !failed && <p className="hint hint--center hint--source">Estimated yearly rates from DeFiLlama at {formatClock(at, locale())}. They change daily, and money you lend or invest can lose value.</p>}
      </Stage>
      {picking && <SourceMenu title="I hold" onClose={() => setPicking(false)} />}
      {estimating && best && best.apy !== null && (
        <EstimateSheet
          rate={best.apy} target={bestVenue?.kind === "vault"} where={bestAsset ? capitalized(bestAsset.want) : [placeOf(best), best.poolMeta].filter(Boolean).join(", ")}
          onDeposit={bestVenue ? (sum) => { setAmountText(sum); setEstimating(false); deposit(best, bestVenue, sum); } : undefined}
          onClose={() => setEstimating(false)}
        />
      )}
      {earn.review && <EarnSheet review={earn.review} onConfirm={earn.confirm} onClose={earn.close} />}
    </>
  );
}
