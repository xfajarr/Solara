import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { BuyFlow } from "~/components/BuyFlow";
import { Coin } from "~/components/Coin";
import { FaucetBanner } from "~/components/FaucetBanner";
import { Icon } from "~/components/Icon";
import { ChartPanel } from "~/components/PriceChart";
import { Stage } from "~/components/Stage";
import { useIssuerPrices } from "~/hooks/useIssuerPrices";
import { usePriceHistory } from "~/hooks/usePriceHistory";
import { capitalized, formatTokens, formatUsd, locale } from "~/lib/format";
import { PRICE_FROM, marketId } from "~/lib/markets";
import { useSession } from "~/session";

export default function AssetPage() {
  const { code = "" } = useParams();
  const { catalog, select, source, network, markets, wallet, mode } = useSession();
  const asset = catalog.assets.find((listed) => listed.code.toLowerCase() === code.toLowerCase());
  const history = usePriceHistory({ horizon: network.horizon, asset, source, resolution: "hour", enabled: Boolean(asset) });
  const issuerPrices = useIssuerPrices(asset?.shelf === "bonds");

  useEffect(() => {
    if (asset) select(asset.id);
  }, [asset, select]);

  const back = <Link className="mini mini--back" to="/app"><Icon name="back" size={16} />{mode === "pro" ? "Explore" : "Buy"}</Link>;
  if (!asset) {
    return (
      <Stage labelledBy="asset-title">
        {back}
        <h1 className="title" id="asset-title">Solara does not list that asset</h1>
      </Stage>
    );
  }

  const market = markets?.get(marketId(asset));
  const line = wallet.account?.balances.find((balance) => balance.asset_code === asset.code && balance.asset_issuer === asset.issuer);
  const held = line ? Number(line.balance) : 0;
  const facts = [
    { label: "Size on Stellar", value: market?.marketCap != null ? formatUsd(market.marketCap, locale()) : "—" },
    { label: "Traded this week", value: market ? formatUsd(market.volume7d, locale()) : "—" },
    { label: "Wallets holding it", value: market?.holders != null ? new Intl.NumberFormat(locale()).format(market.holders) : "—" },
    ...(market?.source ? [{ label: "Price from", value: PRICE_FROM[market.source] }] : [])
  ];

  return (
    <Stage labelledBy="asset-title" wide>
      <FaucetBanner />
      <div className="desk">
        <div className="desk__main">
          {back}
          <header className="asset">
            <span className="orb"><Coin asset={asset} /></span>
            <div>
              <h1 className="title" id="asset-title">{capitalized(asset.want)}</h1>
              <p className="asset__name">{asset.name}, {asset.code}</p>
            </div>
          </header>
          <section className="panel" aria-label="Price">
            <ChartPanel asset={asset} source={source} price={source.dollar && market ? market.price : null} hourly={history} issuerPrice={issuerPrices ? issuerPrices[asset.code] : undefined} week={market ? { spark: market.spark, change: market.change7d } : undefined} />
          </section>
          <dl className="stats">
            {facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
          </dl>
        </div>
        <aside className="desk__side">
          {held > 0 && (
            <p className="panel panel--row">
              <span>You hold</span>
              <strong>{formatTokens(held, null, locale()).text} {asset.code}{market?.price != null ? ", worth " + formatUsd(held * market.price, locale()) : ""}</strong>
            </p>
          )}
          <BuyFlow fixed />
        </aside>
      </div>
    </Stage>
  );
}
