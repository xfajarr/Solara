import { useEffect, useState } from "react";
import { SODAX_ISSUER, USDC } from "../lib/stellar/catalog.ts";
import type { AssetRef } from "~/lib/stellar/types";

export type PricePoint = { time: number; value: number };
export type Candle = { time: number; open: number; high: number; low: number; close: number };
export type PriceHistory = { status: "loading" | "ready" | "error"; points: PricePoint[]; candles: Candle[] };
export type Resolution = "hour" | "day";

type Bucket = { timestamp: string; avg: string; open: string; high: string; low: string; close: string };
type SharePrice = { t: number; o: string; h: string; l: string; c: string };
type Request = { horizon: string; asset: AssetRef | undefined; source: AssetRef & { dollar?: boolean }; resolution: Resolution; enabled: boolean };

export const RESOLUTION_MS: Record<Resolution, number> = { hour: 3600000, day: 86400000 };
const BUCKETS = 200;
const TIMEOUT_MS = 15000;
const STALE_AFTER_SECONDS = 7 * 86400;
const SHARE_PRICES = "https://api.hyperliquid.xyz/info";
const SHARE_INTERVAL: Record<Resolution, string> = { hour: "1h", day: "1d" };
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

export function inSource(shares: Bucket[], sourceDollars: Bucket[]): Bucket[] {
  const dollars = new Map(sourceDollars.map((bucket) => [Number(bucket.timestamp), Number(bucket.avg)]));
  return shares.flatMap((bucket) => {
    const rate = dollars.get(Number(bucket.timestamp));
    const priced = (value: string) => String(Number(value) / (rate as number));
    return rate ? [{ timestamp: bucket.timestamp, avg: priced(bucket.avg), open: priced(bucket.open), high: priced(bucket.high), low: priced(bucket.low), close: priced(bucket.close) }] : [];
  });
}

async function tradeBuckets(url: string): Promise<Bucket[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error("Horizon responded " + response.status);
  return ((await response.json()) as { _embedded: { records: Bucket[] } })._embedded.records;
}

async function shareBuckets(code: string, resolution: Resolution, now: number): Promise<Bucket[]> {
  const response = await fetch(SHARE_PRICES, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({ type: "candleSnapshot", req: { coin: "xyz:" + code, interval: SHARE_INTERVAL[resolution], startTime: now - BUCKETS * RESOLUTION_MS[resolution], endTime: now } })
  });
  if (!response.ok) throw new Error("trade.xyz responded " + response.status);
  return ((await response.json()) as SharePrice[]).map((candle) => ({ timestamp: String(candle.t), avg: candle.c, open: candle.o, high: candle.h, low: candle.l, close: candle.c })).reverse();
}

async function stockBuckets(horizon: string, code: string, source: Request["source"], resolution: Resolution): Promise<Bucket[]> {
  const shares = shareBuckets(code, resolution, Date.now());
  return source.dollar ? shares : inSource(await shares, await tradeBuckets(historyUrl(horizon, source, USDC, resolution)));
}

export function usePriceHistory({ horizon, asset, source, resolution, enabled }: Request): PriceHistory {
  const [history, setHistory] = useState<PriceHistory>(WAITING);
  const code = asset?.code;
  const issuer = asset?.issuer;

  useEffect(() => {
    if (!enabled || !code || (code === source.code && issuer === source.issuer)) return;
    let cancelled = false;
    setHistory(WAITING);
    (issuer === SODAX_ISSUER ? stockBuckets(horizon, code, source, resolution) : tradeBuckets(historyUrl(horizon, { code, issuer: issuer || null }, source, resolution)))
      .then((buckets) => {
        if (cancelled) return;
        const points = recentOnly(toPoints(buckets, resolution, Date.now()), Date.now());
        setHistory({ status: "ready", points, candles: points.length ? toCandles(buckets) : [] });
      })
      .catch(() => { if (!cancelled) setHistory({ status: "error", points: [], candles: [] }); });
    return () => { cancelled = true; };
  }, [enabled, horizon, code, issuer, source.code, source.issuer, source.dollar, resolution]);

  return history;
}
