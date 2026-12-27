import { useState } from "react";
import { Link } from "react-router";
import { Coin } from "~/components/Coin";
import { Icon } from "~/components/Icon";
import { Spark } from "~/components/Spark";
import { capitalized, formatPercent, formatPrice, locale } from "~/lib/format";
import { marketId } from "~/lib/markets";
import type { Market } from "~/lib/markets";
import type { Asset } from "~/lib/stellar/types";
import { useSession } from "~/session";

const ALL = "all";

export const assetPath = (asset: Asset) => "/app/asset/" + asset.code.toLowerCase();

export function Change({ value }: { value: number | null | undefined }) {
  if (value == null) return null;
  const percent = Math.abs(value * 100) < 0.01 ? 0 : value * 100;
  return <small className={percent < 0 ? "change change--down" : "change change--up"}>{(percent > 0 ? "+" : "") + formatPercent(percent, locale())}</small>;
}

function Row({ asset, market }: { asset: Asset; market: Market | undefined }) {
  const points = market ? market.spark.map((value, time) => ({ time, value })) : [];
  return (
    <li>
      <Link className="option" to={assetPath(asset)} prefetch="intent">
        <Coin asset={asset} />
        <span className="option__names"><strong>{capitalized(asset.want)}</strong><small>{asset.code}</small></span>
        <span className={market && (market.change7d ?? 0) < 0 ? "trend trend--down" : "trend"}><Spark points={points} /></span>
        <span className="option__value option__value--stack">
          <strong>{market && market.price !== null ? formatPrice(market.price, locale()).text : "—"}</strong>
          <Change value={market?.change7d} />
        </span>
      </Link>
    </li>
  );
}

export function Explore() {
  const { catalog, markets, testnet } = useSession();
  const [shelf, setShelf] = useState(ALL);
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const volumeOf = (asset: Asset) => markets?.get(marketId(asset))?.volume7d ?? -1;
  const shown = catalog.assets
    .filter((asset) => (shelf === ALL || asset.shelf === shelf) && (!term || (asset.code + " " + asset.want + " " + asset.name).toLowerCase().includes(term)))
    .sort((a, b) => volumeOf(b) - volumeOf(a));

  return (
    <>
      <h1 className="title" id="buy-title">Explore</h1>
      <label className="field field--page">
        <Icon name="search" size={22} />
        <input type="search" placeholder="Search bonds, gold, Nvidia" aria-label="Search assets" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="chips chips--scroll" role="group" aria-label="Kind of asset">
        {[{ id: ALL, title: "All" }, ...catalog.shelves].map((option) => (
          <button key={option.id} type="button" className="chip" aria-pressed={shelf === option.id} onClick={() => setShelf(option.id)}>{option.title}</button>
        ))}
      </div>
      {shown.length > 0
        ? <ul className="list list--gap">{shown.map((asset) => <Row key={asset.id} asset={asset} market={markets?.get(marketId(asset))} />)}</ul>
        : <p className="hint">Nothing matches.</p>}
      {!testnet && <p className="hint hint--center hint--source">Busiest first, by trades against USDC on the Stellar exchange in the past week. Where an asset did not trade there, its price comes from its issuer, the Reflector oracle or CoinGecko.</p>}
    </>
  );
}
