import { Suspense, lazy, useState } from "react";
import { Sheet, SheetHead } from "~/components/Sheet";
import { RESOLUTION_MS, usePriceHistory } from "~/hooks/usePriceHistory";
import type { PriceHistory, Resolution } from "~/hooks/usePriceHistory";
import type { IssuerPrice } from "~/lib/bonds.server";
import { formatMoney, formatPercent, formatPrice, formatTokens, locale } from "~/lib/format";
import type { Asset, Source } from "~/lib/stellar/types";
import { useSession } from "~/session";

type Range = { label: string; secs: number; resolution: Resolution; words: string };
type PriceChartProps = { asset: Asset; source: Source; price: number | null; hourly: PriceHistory; issuerPrice?: IssuerPrice; onClose: () => void };

const DAY = 86400;
const RANGES: Range[] = [
  { label: "1D", secs: DAY, resolution: "hour", words: "past day" },
  { label: "1W", secs: 7 * DAY, resolution: "hour", words: "past week" },
  { label: "1M", secs: 30 * DAY, resolution: "day", words: "past month" },
  { label: "6M", secs: 180 * DAY, resolution: "day", words: "past 6 months" }
];
const INK = "#17130e";

const Liveline = lazy(() => import("liveline").then((module) => ({ default: module.Liveline })));


export function PriceChart({ asset, source, price, hourly, issuerPrice, onClose }: PriceChartProps) {
  const { network } = useSession();
  const [range, setRange] = useState(RANGES[1]);
  const [candles, setCandles] = useState(false);
  const daily = usePriceHistory({ horizon: network.horizon, asset, source, resolution: "day", enabled: range.resolution === "day" });
  const loaded = range.resolution === "day" ? daily : hourly;
  const history = loaded.points;
  const loading = loaded.status === "loading";

  const now = Date.now() / 1000;
  const lastTrade = history.length ? history[history.length - 1] : null;
  const latest = price ?? (lastTrade ? lastTrade.value : null);
  const shown = history.filter((point) => point.time >= now - range.secs);
  const data = price && shown.length ? [...shown, { time: now, value: price }] : shown;
  const change = latest && shown.length ? latest / shown[0].value - 1 : null;

  const money = (value: number) => (!source.dollar ? formatTokens(value, null, locale()).text + " " + source.code : issuerPrice ? formatMoney(value, "USD", locale()) : formatPrice(value, locale()).text);
  const clock = new Intl.DateTimeFormat(locale(), range.secs > DAY ? { month: "short", day: "numeric" } : { hour: "numeric", minute: "2-digit" });
  const reference = issuerPrice && source.dollar && issuerPrice.currency === "USD" ? { value: issuerPrice.price } : undefined;

  return (
    <Sheet onClose={onClose} labelledBy="chart-title" className="chart">
      <SheetHead id="chart-title" title={asset.code + " price"} onClose={onClose} />
      <p className="chart__now">
        <strong>{latest ? money(latest) : "—"}</strong>
        {change !== null && <span className={change < 0 ? "chart__change chart__change--down" : "chart__change"}>{(change > 0 ? "+" : "") + formatPercent(change * 100, locale())} in the {range.words}</span>}
      </p>
      <div className="chart__plot">
        <Suspense fallback={null}>
          <Liveline
            mode={candles ? "candle" : "line"} candles={loaded.candles} candleWidth={RESOLUTION_MS[range.resolution] / 1000}
            data={data} value={latest ?? 0} loading={loading} window={range.secs} theme="light" color={INK}
            exaggerate momentum={false} referenceLine={reference} formatValue={money} formatTime={(time) => clock.format(time * 1000)}
            emptyText={lastTrade ? "No " + asset.code + " trades in the " + range.words : "No recent " + asset.code + " trades"}
          />
        </Suspense>
      </div>
      <div className="chart__controls">
        <div className="chart__ranges" role="group" aria-label="Time range">
          {RANGES.map((option) => (
            <button key={option.label} type="button" className="chip" aria-pressed={option === range} onClick={() => setRange(option)}>{option.label}</button>
          ))}
        </div>
        <div className="net" role="group" aria-label="Chart type" data-active={candles ? 1 : 0}>
          <button type="button" className="net__item" aria-pressed={!candles} onClick={() => setCandles(false)}>Line</button>
          <button type="button" className="net__item" aria-pressed={candles} onClick={() => setCandles(true)}>Candles</button>
        </div>
      </div>
      <p className="hint hint--center">
        {candles ? "Each candle is one " + range.resolution + " of trades" : "Average price of trades"} on the Stellar exchange, in {source.code}.
        {candles ? " A long thin line is a single trade far from the usual price." : ""}
        {reference ? " The dashed line is the issuer's own value, " + money(reference.value) + "." : ""}
        {!loading && !lastTrade ? " Nobody has traded " + asset.code + " for " + source.code + " there in the past week." : ""}
      </p>
    </Sheet>
  );
}
