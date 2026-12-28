import { Icon } from "~/components/Icon";
import type { IconName } from "~/components/Icon";
import { Spark } from "~/components/Spark";
import type { PricePoint } from "~/hooks/usePriceHistory";
import type { IssuerPrice } from "~/lib/bonds.server";
import { formatMoney, formatPercent, locale } from "~/lib/format";
import type { Asset, SwapRoute } from "~/lib/stellar/types";

type Insight = { icon: IconName; tone: "good" | "warn" | "plain"; text: string };
type Deal = { asset: Asset; route: SwapRoute; each: string; issuerPrice?: IssuerPrice; premium: number | null; gain: number | null };
type PriceBlockProps = Deal & { at: string | null; points: PricePoint[]; brief: boolean; onChart: () => void };

const PREMIUM_NOTE = 0.01;

function insightsFor({ asset, route, issuerPrice, premium, gain }: Deal): Insight[] {
  const found: Insight[] = [];
  const venue = route.offer ? route.offer.venue : null;
  if (issuerPrice && premium !== null) {
    const value = formatMoney(issuerPrice.price, "USD", locale());
    found.push(premium >= PREMIUM_NOTE
      ? { icon: "shield", tone: "warn", text: "You pay " + formatPercent(premium * 100, locale()) + " more than " + value + ", the value Etherfuse, the issuer, puts on 1 " + asset.code + "." }
      : { icon: "verified", tone: "good", text: "Fair price. Etherfuse, the issuer, values 1 " + asset.code + " at " + value + "." });
  }
  if (venue === "xoxno") {
    found.push({
      icon: "verified", tone: "good",
      text: "Best price found on " + route.hops.join(" and ") + (gain === null ? ". The Stellar DEX has no sellers for this." : ", " + formatPercent(gain * 100, locale()) + " more than the Stellar DEX.")
    });
  }
  if (venue === "sodax") found.push({ icon: "clock", tone: "plain", text: "Filled by SODAX from the Robinhood stock token market. It arrives in your wallet a few minutes after you pay." });
  return found;
}

export function PriceBlock({ at, points, brief, onChart, ...deal }: PriceBlockProps) {
  const { asset, each } = deal;
  const insights = insightsFor(deal).filter((insight) => !brief || insight.tone !== "plain");
  if (brief && !insights.length) return null;
  const label = "Price per " + (asset.unit ? asset.unit.name : asset.code);
  const figure = (
    <>
      <small className="price__label">{label}</small>
      {at && <small className="price__at">at {at}</small>}
      <strong className="price__figure">{each}</strong>
    </>
  );
  return (
    <div className="price">
      {brief ? null : points.length > 0 ? (
        <button type="button" className="price__main" aria-haspopup="dialog" aria-label={label + ": " + each + ". Open the price chart"} onClick={onChart}>
          {figure}
          <Spark points={points} />
          <span className="price__open">Chart<Icon name="right" size={14} /></span>
        </button>
      ) : <div className="price__main">{figure}</div>}
      {insights.length > 0 && (
        <ul className="price__notes">
          {insights.map((insight) => (
            <li key={insight.text} className={"price__note price__note--" + insight.tone}><Icon name={insight.icon} size={18} /><span>{insight.text}</span></li>
          ))}
        </ul>
      )}
    </div>
  );
}
