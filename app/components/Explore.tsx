import { useState } from "react";
import { Link } from "react-router";
import { Coin } from "~/components/Coin";
import { Icon } from "~/components/Icon";
import { Spark } from "~/components/Spark";
import { capitalized, formatPercent, formatPrice, formatUsd, locale } from "~/lib/format";
import { marketId } from "~/lib/markets";
import type { Market } from "~/lib/markets";
import type { Asset } from "~/lib/stellar/types";
import { useSession } from "~/session";

const ALL = "all";

type SortKey = "price" | "change" | "volume";
const SORTS: { key: SortKey; label: string; wide?: boolean }[] = [{ key: "price", label: "Price" }, { key: "change", label: "This week", wide: true }, { key: "volume", label: "Traded this week" }];
const valueOf = (market: Market | undefined, key: SortKey) => (key === "price" ? market?.price : key === "change" ? market?.change7d : market?.volume7d) ?? null;

export const assetPath = (asset: Asset) => "/app/asset/" + asset.code.toLowerCase();

export function Change({ value }: { value: number | null | undefined }) {
  if (value == null) return null;
  const percent = Math.abs(value * 100) < 0.01 ? 0 : value * 100;
  return <small className={percent < 0 ? "change change--down" : "change change--up"}>{(percent > 0 ? "+" : "") + formatPercent(percent, locale())}</small>;
}

type Listed = { asset: Asset; market: Market | undefined; kind: string };

const priceOf = (market: Market | undefined) => (market && market.price !== null ? formatPrice(market.price, locale()).text : "—");
const falling = (market: Market | undefined) => Boolean(market && (market.change7d ?? 0) < 0);
const sparkOf = (market: Market | undefined) => (market ? market.spark.map((value, time) => ({ time, value })) : []);

function Pick({ asset, market, kind }: Listed) {
  return (
    <li>
      <Link className="pick" to={assetPath(asset)} prefetch="intent">
        <span className={"pick__art pick__art--" + asset.shelf}>
          <small className="pick__kind">{kind}</small>
          <span className="orb"><Coin asset={asset} /></span>
        </span>
        <span className="pick__body">
          <strong className="pick__name">{capitalized(asset.want)}</strong>
          <span className="pick__price">{priceOf(market)}</span>
          <span className="pick__week"><Change value={market?.change7d} />{market?.change7d != null && <small>this week</small>}</span>
          <span className="pick__go">Buy</span>
        </span>
      </Link>
    </li>
  );
}

function Row({ asset, market, kind }: Listed) {
  return (
    <li>
      <Link className="option row" to={assetPath(asset)} prefetch="intent">
        <Coin asset={asset} />
        <span className="option__names"><strong>{capitalized(asset.want)}</strong><small>{asset.code}</small></span>
        <span className="row__kind">{kind}</span>
        <strong className="row__price">{priceOf(market)}</strong>
        <span className={falling(market) ? "trend trend--down" : "trend"}><Spark points={sparkOf(market)} /></span>
        <span className="row__change"><Change value={market?.change7d} /></span>
        <span className="row__volume">{market ? formatUsd(market.volume7d, locale()) : "—"}</span>
        <span className="tag row__buy">Buy</span>
      </Link>
    </li>
  );
}

export function Explore() {
  const { catalog, markets } = useSession();
  const [shelf, setShelf] = useState(ALL);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; down: boolean }>({ key: "volume", down: true });
  const term = query.trim().toLowerCase();
  const volumeOf = (asset: Asset) => markets?.get(marketId(asset))?.volume7d ?? -1;
  const listed = (asset: Asset): Listed => ({ asset, market: markets?.get(marketId(asset)), kind: catalog.shelves.find((option) => option.id === asset.shelf)?.title || "" });
  const busiest = [...catalog.assets].sort((a, b) => volumeOf(b) - volumeOf(a));
  const picks = catalog.shelves.map((option) => busiest.find((asset) => asset.shelf === option.id && asset.access !== "issuer")).filter((asset): asset is Asset => Boolean(asset));
  const ranked = (asset: Asset) => valueOf(markets?.get(marketId(asset)), sort.key);
  const shown = busiest
    .filter((asset) => (shelf === ALL || asset.shelf === shelf) && (!term || (asset.code + " " + asset.want + " " + asset.name).toLowerCase().includes(term)))
    .sort((a, b) => {
      const [left, right] = [ranked(a), ranked(b)];
      if (left === null || right === null) return Number(left === null) - Number(right === null);
      return sort.down ? right - left : left - right;
    });

  return (
    <>
      <h1 className="title" id="buy-title">Explore</h1>
      {picks.length > 1 && <ul className="picks" aria-label="Most traded of each kind">{picks.map((asset) => <Pick key={asset.id} {...listed(asset)} />)}</ul>}
      <div className="board">
        <div className="board__head">
          <label className="field">
            <Icon name="search" size={22} />
            <input type="search" placeholder="Search bonds, gold, Nvidia" aria-label="Search assets" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <div className="chips chips--scroll" role="group" aria-label="Kind of asset">
            {[{ id: ALL, title: "All" }, ...catalog.shelves].map((option) => (
              <button key={option.id} type="button" className="chip" aria-pressed={shelf === option.id} onClick={() => setShelf(option.id)}>{option.title}</button>
            ))}
          </div>
        </div>
        <p className="board__cols">
          <span>Asset</span><span>Kind</span>
          {SORTS.map((option) => (
            <button key={option.key} type="button" className={option.wide ? "board__sort board__sort--wide" : "board__sort"} aria-pressed={sort.key === option.key} onClick={() => setSort({ key: option.key, down: sort.key === option.key ? !sort.down : true })}>
              {option.label}<i className={sort.key === option.key && !sort.down ? "board__arrow board__arrow--up" : "board__arrow"} />
            </button>
          ))}
        </p>
        {shown.length > 0
          ? <ul className="list">{shown.map((asset) => <Row key={asset.id} {...listed(asset)} />)}</ul>
          : <p className="hint">Nothing matches.</p>}
      </div>
    </>
  );
}
