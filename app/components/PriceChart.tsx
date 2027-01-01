import { Suspense, lazy, useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Sheet, SheetHead } from "~/components/Sheet";
import { Spark } from "~/components/Spark";
import { RESOLUTION_MS, usePriceHistory } from "~/hooks/usePriceHistory";
import type { PriceHistory, Resolution } from "~/hooks/usePriceHistory";
import type { IssuerPrice } from "~/lib/bonds.server";
import { clampView, inView, shiftedToNow, zoomAt } from "~/lib/chartView";
import type { ChartView } from "~/lib/chartView";
import { formatMoney, formatPercent, formatPrice, formatTokens, locale } from "~/lib/format";
import type { Asset, Source } from "~/lib/stellar/types";
import { useSession } from "~/session";

type Range = { label: string; secs: number; words: string };
type Week = { spark: number[]; change: number | null };
type ChartPanelProps = { asset: Asset; source: Source; price: number | null; hourly: PriceHistory; issuerPrice?: IssuerPrice; week?: Week };
type PriceChartProps = ChartPanelProps & { onClose: () => void };

const DAY = 86400;
const RANGES: Range[] = [
  { label: "1D", secs: DAY, words: "past day" },
  { label: "1W", secs: 7 * DAY, words: "past week" },
  { label: "1M", secs: 30 * DAY, words: "past month" },
  { label: "6M", secs: 180 * DAY, words: "past 6 months" }
];
const INK = "#17130e";
const HOURLY_UP_TO = 8 * DAY;
const AXIS_WIDTH = 80;
const WHEEL_ZOOM = 0.0015;
const BUTTON_ZOOM = 1.6;

const labelScale = (price: number) => 10 ** Math.max(0, 3 - Math.floor(Math.log10(price)));

const Liveline = lazy(() => import("liveline").then((module) => ({ default: module.Liveline })));

export function ChartPanel({ asset, source, price, hourly, issuerPrice, week }: ChartPanelProps) {
  const { network } = useSession();
  const [view, setView] = useState<ChartView>({ window: RANGES[1].secs, pan: 0 });
  const [candles, setCandles] = useState(false);
  const [dragging, setDragging] = useState(false);
  const plot = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; pan: number } | null>(null);
  const daily = usePriceHistory({ horizon: network.horizon, asset, source, resolution: "day", enabled: true });

  const now = Date.now() / 1000;
  const end = now - view.pan;
  const earliest = daily.points[0] || hourly.points[0];
  const maxBack = useRef(0);
  maxBack.current = earliest ? now - earliest.time : 0;

  const hourlyReaches = hourly.points.length > 0 && end - view.window >= hourly.points[0].time;
  const resolution: Resolution = view.window <= HOURLY_UP_TO && (hourlyReaches || !daily.points.length) ? "hour" : "day";
  const loaded = resolution === "hour" ? hourly : daily;
  const loading = loaded.status === "loading";
  const live = view.pan === 0;
  const range = live ? RANGES.find((option) => option.secs === view.window) : undefined;

  const lastTrade = loaded.points.length ? loaded.points[loaded.points.length - 1] : null;
  const latest = price ?? (lastTrade ? lastTrade.value : null);
  const visible = inView(loaded.points, view, now);
  const atEdge = live ? latest : visible.length ? visible[visible.length - 1].value : null;
  const change = atEdge && visible.length ? atEdge / visible[0].value - 1 : null;

  const scale = labelScale(latest ?? 1);
  const shifted = shiftedToNow(loaded.points, view, now);
  const data = (live && price && visible.length ? [...shifted, { time: now, value: price }] : shifted).map((point) => ({ time: point.time, value: point.value * scale }));
  const bars = shiftedToNow(loaded.candles, view, now).map((bar) => ({ time: bar.time, open: bar.open * scale, high: bar.high * scale, low: bar.low * scale, close: bar.close * scale }));

  const money = (value: number) => (!source.dollar ? formatTokens(value, null, locale()).text + " " + source.code : issuerPrice ? formatMoney(value, "USD", locale()) : formatPrice(value, locale()).text);
  const clock = new Intl.DateTimeFormat(locale(), view.window > 2 * DAY ? { month: "short", day: "numeric" } : { hour: "numeric", minute: "2-digit" });
  const issuerValue = issuerPrice && source.dollar && issuerPrice.currency === "USD" ? issuerPrice.price : null;

  const move = (next: ChartView) => setView(clampView(next, maxBack.current));
  const plotWidth = () => Math.max((plot.current?.clientWidth ?? 0) - AXIS_WIDTH, 1);

  useEffect(() => {
    const node = plot.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const box = node.getBoundingClientRect();
      const width = Math.max(box.width - AXIS_WIDTH, 1);
      setView((current) => clampView(Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? { window: current.window, pan: current.pan - event.deltaX / width * current.window }
        : zoomAt(current, Math.exp(event.deltaY * WHEEL_ZOOM), (event.clientX - box.left) / width), maxBack.current));
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = { x: event.clientX, pan: view.pan };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const onDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current) move({ window: view.window, pan: drag.current.pan + (event.clientX - drag.current.x) / plotWidth() * view.window });
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  const untraded = hourly.status !== "loading" && daily.status !== "loading" && !hourly.points.length && !daily.points.length;
  if (untraded) {
    const moved = week ? week.change : null;
    return (
      <>
        <p className="chart__now">
          <strong>{latest ? money(latest) : "—"}</strong>
          {moved !== null && <span className={moved < 0 ? "chart__change chart__change--down" : "chart__change"}>{(moved > 0 ? "+" : "") + formatPercent(moved * 100, locale())} in the past week</span>}
        </p>
        {week && week.spark.length > 1 && <span className={moved !== null && moved < 0 ? "trend trend--down chart__week" : "trend chart__week"}><Spark points={week.spark.map((value, time) => ({ time, value }))} /></span>}
      </>
    );
  }

  return (
    <>
      <p className="chart__now">
        <strong>{latest ? money(latest) : "—"}</strong>
        {change !== null && <span className={change < 0 ? "chart__change chart__change--down" : "chart__change"}>{(change > 0 ? "+" : "") + formatPercent(change * 100, locale())} in {range ? "the " + range.words : "this view"}</span>}
      </p>
      <div className="chart__plot" ref={plot} onPointerDown={startDrag} onPointerMove={onDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
        <Suspense fallback={null}>
          <Liveline
            mode={candles ? "candle" : "line"} candles={bars} candleWidth={RESOLUTION_MS[resolution] / 1000}
            data={data} value={(atEdge ?? 0) * scale} loading={loading} window={view.window} theme="light" color={INK} pulse={live} cursor={dragging ? "grabbing" : "crosshair"}
            exaggerate momentum={false} referenceLine={issuerValue ? { value: issuerValue * scale } : undefined} formatValue={(value) => money(value / scale)} formatTime={(time) => clock.format((time - view.pan) * 1000)}
            emptyText={lastTrade ? "No " + asset.code + " trades in this view" : "No recent " + asset.code + " trades"}
          />
        </Suspense>
      </div>
      <div className="chart__controls">
        <div className="chart__ranges" role="group" aria-label="Time range">
          {RANGES.map((option) => (
            <button key={option.label} type="button" className="chip" aria-pressed={option === range} onClick={() => move({ window: option.secs, pan: 0 })}>{option.label}</button>
          ))}
          <button type="button" className="chip" aria-label="Zoom out" onClick={() => move(zoomAt(view, BUTTON_ZOOM, 1))}>−</button>
          <button type="button" className="chip" aria-label="Zoom in" onClick={() => move(zoomAt(view, 1 / BUTTON_ZOOM, 1))}>+</button>
          {!live && <button type="button" className="chip" onClick={() => move({ window: view.window, pan: 0 })}>Latest</button>}
        </div>
        <div className="net" role="group" aria-label="Chart type" data-active={candles ? 1 : 0}>
          <button type="button" className="net__item" aria-pressed={!candles} onClick={() => setCandles(false)}>Line</button>
          <button type="button" className="net__item" aria-pressed={candles} onClick={() => setCandles(true)}>Candles</button>
        </div>
      </div>
      {asset.shelf === "stocks" && <p className="hint hint--center">Share price from trade.xyz. The token follows it.</p>}
      {issuerValue && <p className="hint hint--center">The dashed line is the issuer's own value, {money(issuerValue)}.</p>}
    </>
  );
}

export function PriceChart({ onClose, ...panel }: PriceChartProps) {
  return (
    <Sheet onClose={onClose} labelledBy="chart-title" className="chart">
      <SheetHead id="chart-title" title={panel.asset.code + " price"} onClose={onClose} />
      <ChartPanel {...panel} />
    </Sheet>
  );
}
