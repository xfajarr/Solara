import { useEffect, useState } from "react";
import type { AssetRef } from "~/lib/stellar/types";

export type PricePoint = { time: number; value: number };
export type Candle = { time: number; open: number; high: number; low: number; close: number };
export type PriceHistory = { status: "loading" | "ready" | "error"; points: PricePoint[]; candles: Candle[] };
export type Resolution = "hour" | "day";

type Bucket = { timestamp: string; avg: string; open: string; high: string; low: string; close: string };
type Request = { horizon: string; asset: AssetRef | undefined; source: AssetRef; resolution: Resolution; enabled: boolean };

export const RESOLUTION_MS: Record<Resolution, number> = { hour: 3600000, day: 86400000 };
const BUCKETS = 200;
const TIMEOUT_MS = 15000;
const STALE_AFTER_SECONDS = 7 * 86400;
const WAITING: PriceHistory = { status: "loading", points: [], candles: [] };

function side(name: "base" | "counter", asset: AssetRef): string {
  if (!asset.issuer) return name + "_asset_type=native";
  const type = asset.code.length > 4 ? "credit_alphanum12" : "credit_alphanum4";
  return name + "_asset_type=" + type + "&" + name + "_asset_code=" + asset.code + "&" + name + "_asset_issuer=" + asset.issuer;
}

export function historyUrl(horizon: string, asset: AssetRef, source: AssetRef, resolution: Resolution): string {
  return horizon + "/trade_aggregations?" + side("base", asset) + "&" + side("counter", source) + "&resolution=" + RESOLUTION_MS[resolution] + "&limit=" + BUCKETS + "&order=desc";
}

export function toPoints(buckets: Bucket[], resolution: Resolution, now: number): PricePoint[] {
  return buckets
    .map((bucket) => ({ time: Math.min(Number(bucket.timestamp) + RESOLUTION_MS[resolution], now) / 1000, value: Number(bucket.avg) }))
    .filter((point) => point.value > 0)
    .reverse();
}

export function toCandles(buckets: Bucket[]): Candle[] {
  return buckets
    .map((bucket) => ({ time: Number(bucket.timestamp) / 1000, open: Number(bucket.open), high: Number(bucket.high), low: Number(bucket.low), close: Number(bucket.close) }))
    .filter((candle) => candle.low > 0)
    .reverse();
}

export function recentOnly(points: PricePoint[], now: number): PricePoint[] {
  const last = points[points.length - 1];
  return last && now / 1000 - last.time <= STALE_AFTER_SECONDS ? points : [];
}

export function usePriceHistory({ horizon, asset, source, resolution, enabled }: Request): PriceHistory {
  const [history, setHistory] = useState<PriceHistory>(WAITING);
  const code = asset?.code;
  const issuer = asset?.issuer;

  useEffect(() => {
    if (!enabled || !code || (code === source.code && issuer === source.issuer)) return;
    let cancelled = false;
    setHistory(WAITING);
    fetch(historyUrl(horizon, { code, issuer: issuer || null }, source, resolution), { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then((response) => (response.ok ? (response.json() as Promise<{ _embedded: { records: Bucket[] } }>) : Promise.reject(new Error("Horizon responded " + response.status))))
      .then((body) => {
        if (cancelled) return;
        const points = recentOnly(toPoints(body._embedded.records, resolution, Date.now()), Date.now());
        setHistory({ status: "ready", points, candles: points.length ? toCandles(body._embedded.records) : [] });
      })
      .catch(() => { if (!cancelled) setHistory({ status: "error", points: [], candles: [] }); });
    return () => { cancelled = true; };
  }, [enabled, horizon, code, issuer, source.code, source.issuer, resolution]);

  return history;
}
