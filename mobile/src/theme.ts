export const color = {
  ink: "#17130e",
  muted: "#716a5f",
  soft: "rgba(23, 19, 14, 0.42)",
  surface: "#ffffff",
  glass: "rgba(255, 255, 255, 0.6)",
  tint: "rgba(23, 19, 14, 0.05)",
  edge: "rgba(23, 19, 14, 0.12)",
  accent: "#ffc531",
  good: "#1f8a54",
  bad: "#a5301b",
  page: "#fffdf8",
  scrim: "rgba(23, 19, 14, 0.3)"
};

export const font = {
  regular: "Figtree_400Regular",
  medium: "Figtree_500Medium",
  semibold: "Figtree_600SemiBold"
};

export const shadow = {
  card: "0px 1px 2px rgba(120, 82, 20, 0.06), 0px 14px 40px rgba(120, 82, 20, 0.12)",
  hero: "0px 1px 2px rgba(23, 19, 14, 0.2), 0px 14px 36px rgba(23, 19, 14, 0.26)",
  pill: "0px 1px 2px rgba(120, 82, 20, 0.14)",
  bar: "0px 14px 40px rgba(120, 82, 20, 0.22)"
};

export const radius = { card: 26, sheet: 30, tile: 20, row: 18, full: 999 };

export const GUTTER = 18;

type Shades = { art: [string, string]; coin: string };

export const shelfColor: Record<string, Shades> = {
  bonds: { art: ["#e6f4ec", "#cfe9da"], coin: "#1d6b50" },
  dollars: { art: ["#e2eff7", "#cde2ef"], coin: "#2b6a8a" },
  stocks: { art: ["#e9eafc", "#d5d8f6"], coin: "#3f4baf" },
  metals: { art: ["#fdf2d4", "#f6e0a6"], coin: "#b58a25" },
  currencies: { art: ["#f9e6ee", "#f1d0de"], coin: "#b0527a" },
  test: { art: ["#fdf2d4", "#f6e0a6"], coin: "#17130e" }
};

export const fluid = (width: number, share: number, least: number, most: number) => Math.min(most, Math.max(least, width * share));
