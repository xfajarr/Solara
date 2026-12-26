import { Link } from "react-router";
import { useMemo, useState } from "react";
import { AmountInput, SourcePick } from "~/components/Ask";
import { Coin, SourceCoin } from "~/components/Coin";
import { Icon } from "~/components/Icon";
import { SourceMenu } from "~/components/SourceMenu";
import { Stage } from "~/components/Stage";
import { useYields } from "~/hooks/useYields";
import { capitalized, formatClock, formatEarned, formatPercent, formatUsd, locale } from "~/lib/format";
import type { Asset } from "~/lib/stellar/types";
import type { Pool } from "~/lib/yields.server";
import { useSession } from "~/session";

const LARGE_POOL_USD = 1e6;
const MIN_APY = 0.01;
const PROJECT_NAMES: Record<string, string> = {
  "blend-pools-v2": "Blend", "gami-labs": "Gami Labs", "ondo-yield-assets": "Ondo",
  "curve-dex": "Curve", defindex: "DeFindex", "blnt-v3": "BLNT", "xoxno-lending": "XOXNO"
};

const placeOf = (pool: Pool) => PROJECT_NAMES[pool.project] || pool.project;
const poolPage = (pool: Pool) => "https://defillama.com/yields/pool/" + pool.pool;
const buyLink = (asset: Asset) => "/app?want=" + asset.code;

const paysOn = (pool: Pool, held: string) => pool.symbol === held || pool.symbol === "EARN" + held || (held === "USDC" && pool.symbol === "USDY");

function headline(failed: boolean, loaded: boolean, best: Pool | null, amount: string | null) {
  if (failed) return "Rates could not be loaded";
  if (!loaded) return "Looking for the best rate";
  if (!best) return "Nothing large enough yet";
  return amount ? "You could earn about" : "Best rate right now";
}

export default function Earn() {
  const { source, catalog, amount, testnet } = useSession();
  const { pools, at, failed, retry } = useYields();
  const [picking, setPicking] = useState(false);
  const held = source.code;

  const options = useMemo(() => (pools || [])
    .filter((pool) => pool.exposure !== "multi" && (pool.apy ?? 0) >= MIN_APY && paysOn(pool, held))
    .sort((a, b) => (b.apy ?? -Infinity) - (a.apy ?? -Infinity)), [pools, held]);
  const large = options.filter((pool) => (pool.tvlUsd ?? 0) >= LARGE_POOL_USD);
  const small = options.filter((pool) => (pool.tvlUsd ?? 0) < LARGE_POOL_USD);
  const best = large[0] || null;

  const buyable = (pool: Pool) => (pool.symbol === held ? null : catalog.assets.find((asset) => asset.code === pool.symbol && asset.access === "quote") || null);
  const rate = (pool: Pool) => formatPercent(pool.apy, locale());
  const inside = (pool: Pool) => formatUsd(pool.tvlUsd, locale()) + " inside";
  const earned = (pool: Pool) => (amount && pool.apy !== null ? formatEarned(Number(amount) * pool.apy / 100, source, locale()) : rate(pool));

  const row = (pool: Pool) => {
    const asset = buyable(pool);
    const inner = (
      <>
        {asset ? <Coin asset={asset} /> : <SourceCoin source={source} />}
        <span className="option__names">
          <strong>{asset ? capitalized(asset.want) : held + " on " + placeOf(pool)}</strong>
          <small>{[inside(pool), asset ? pool.symbol + " by " + placeOf(pool) : pool.poolMeta].filter(Boolean).join(", ")}</small>
        </span>
        <span className="option__value option__value--stack"><strong>{earned(pool)}</strong><small>{rate(pool)} a year</small></span>
        {asset ? <span className="tag">Buy</span> : <Icon name="out" size={18} />}
      </>
    );
    return (
      <li key={pool.pool}>
        {asset
          ? <Link className="option" to={buyLink(asset)}>{inner}</Link>
          : <a className="option" href={poolPage(pool)} target="_blank" rel="noopener">{inner}</a>}
      </li>
    );
  };

  const bestAsset = best ? buyable(best) : null;

  return (
    <>
      <Stage labelledBy="earn-title">
        <h1 className="sr-only" id="earn-title">Earn on what you hold</h1>
        {testnet && <p className="banner">These are mainnet rates. Testnet has no real pools.</p>}

        <form className="ask" noValidate onSubmit={(event) => event.preventDefault()}>
          <p className="ask__line">
            <label className="ask__word" htmlFor="held">I hold</label>
            <AmountInput id="held" />
            <SourcePick verb="I hold" onClick={() => setPicking(true)} />
          </p>
        </form>

        <div className="answer">
          <div className="answer__head">
            <span className="answer__coin">{bestAsset ? <Coin asset={bestAsset} /> : <SourceCoin source={source} />}</span>
            <div className="answer__main">
              <p className="answer__label">{headline(failed, Boolean(pools), best, amount)}</p>
              {failed
                ? <p className="answer__big answer__big--words">—</p>
                : !pools
                  ? <p className="answer__big is-loading" aria-live="polite" />
                  : <p className="answer__big answer__big--in answer__big--words" aria-live="polite">{best ? earned(best) + " a year" : "No " + held + " pool holds over $1M"}</p>}
              {!amount && !failed && <p className="answer__rate answer__rate--problem">Type an amount above zero.</p>}
            </div>
          </div>
          {best && !failed && (
            <>
              <div className="answer__foot">
                <span className="trust"><Icon name="verified" size={18} /><span>{rate(best)} a year {bestAsset ? "as " + bestAsset.want : "in the " + placeOf(best) + " pool"}. {inside(best)}{best.apyMean30d ? ", " + formatPercent(best.apyMean30d, locale()) + " on average over 30 days" : ""}.</span></span>
              </div>
              {(best.apyReward ?? 0) > 0 && <p className="note">Part of this rate is paid in reward tokens, not in {held}.</p>}
              {bestAsset
                ? <Link className="cta" to={buyLink(bestAsset)}>Buy {bestAsset.want}</Link>
                : <a className="cta" href={poolPage(best)} target="_blank" rel="noopener">See this pool<Icon name="out" size={18} /></a>}
              {!bestAsset && <p className="hint hint--center">Solara cannot deposit into pools yet. This opens the pool's page on DeFiLlama.</p>}
            </>
          )}
          {failed && <button className="cta" type="button" onClick={retry}>Try again</button>}
        </div>

        {large.length > 1 && (
          <>
            <h2 className="subhead">Other ways to earn on {held}</h2>
            <ul className="list">{large.slice(1).map(row)}</ul>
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
    </>
  );
}
