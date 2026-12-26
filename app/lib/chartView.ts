export type ChartView = { window: number; pan: number };

const DAY = 86400;
const VIEW_MARGIN = 0.5;

export const MIN_WINDOW = DAY / 4;
export const MAX_WINDOW = 200 * DAY;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

export function clampView(view: ChartView, maxBack: number): ChartView {
  const window = clamp(view.window, MIN_WINDOW, MAX_WINDOW);
  return { window, pan: clamp(view.pan, 0, Math.max(maxBack - window, 0)) };
}

export function zoomAt(view: ChartView, factor: number, anchor: number): ChartView {
  const window = clamp(view.window * factor, MIN_WINDOW, MAX_WINDOW);
  return { window, pan: view.pan + (1 - clamp(anchor, 0, 1)) * (view.window - window) };
}

export function inView<T extends { time: number }>(points: T[], view: ChartView, now: number): T[] {
  const end = now - view.pan;
  return points.filter((point) => point.time <= end && point.time >= end - view.window);
}

export function shiftedToNow<T extends { time: number }>(points: T[], view: ChartView, now: number): T[] {
  const end = now - view.pan;
  const start = end - view.window * (1 + VIEW_MARGIN);
  return points.filter((point) => point.time <= end && point.time >= start).map((point) => ({ ...point, time: point.time + view.pan }));
}
