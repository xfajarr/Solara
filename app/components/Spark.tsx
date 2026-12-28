import type { PricePoint } from "~/hooks/usePriceHistory";

const WIDTH = 96;
const HEIGHT = 32;
const INSET = 3;
const OUTLIER_SHARE = 0.05;

export function Spark({ points, filled = false }: { points: PricePoint[]; filled?: boolean }) {
  if (points.length < 2) return null;
  const sorted = points.map((point) => point.value).sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * OUTLIER_SHARE)];
  const high = sorted[Math.ceil(sorted.length * (1 - OUTLIER_SHARE)) - 1];
  const span = high - low || 1;
  const start = points[0].time;
  const length = points[points.length - 1].time - start || 1;
  const path = points
    .map((point) => ((point.time - start) / length * WIDTH).toFixed(1) + "," + (HEIGHT - INSET - (Math.min(Math.max(point.value, low), high) - low) / span * (HEIGHT - INSET * 2)).toFixed(1))
    .join(" ");
  return (
    <svg className="spark" viewBox={"0 0 " + WIDTH + " " + HEIGHT} width={WIDTH} height={HEIGHT} preserveAspectRatio="none" aria-hidden="true">
      {filled && <polygon points={path + " " + WIDTH + "," + HEIGHT + " 0," + HEIGHT} fill="currentColor" opacity="0.14" />}
      <polyline points={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
