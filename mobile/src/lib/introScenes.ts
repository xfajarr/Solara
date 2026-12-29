import type { IntroArtName } from "@/components/IntroArt";

export type Piece = {
  art: IntroArtName;
  size: number;
  x: number;
  y: number;
  turn?: number;
  drift: number;
  float: number;
  delay: number;
  twinkle?: number;
};

export const HALO = { size: 1.1, opacity: 0.06, turnMs: 40000 };

export const ASSETS_PIECES: Piece[] = [
  { art: "treasury", size: 0.56, x: 0.5, y: 0.42, drift: -20, float: 4, delay: 0 },
  { art: "usdy", size: 0.18, x: 0.82, y: 0.22, drift: -70, float: 8, delay: 3 },
  { art: "gold", size: 0.15, x: 0.16, y: 0.24, drift: -90, float: 9, delay: 4 },
  { art: "bars", size: 0.4, x: 0.3, y: 0.7, drift: -45, float: 5, delay: 1 },
  { art: "bond", size: 0.32, x: 0.74, y: 0.68, turn: 12, drift: -60, float: 6, delay: 2 }
];

export const SENTENCE_BACK: Piece[] = [
  { art: "bubble", size: 0.38, x: 0.22, y: 0.13, turn: -8, drift: -30, float: 6, delay: 0 }
];

export const SENTENCE_FRONT: Piece[] = [
  { art: "check", size: 0.22, x: 0.86, y: 0.74, drift: -70, float: 5, delay: 15 }
];

export const SENTENCE_CARD = { panelShare: 0.86, startMs: 90, wantMs: 480, goldMs: 700, withMs: 920, usdcMs: 1140 };

export const EARNING_PIECES: Piece[] = [
  { art: "sprout", size: 0.6, x: 0.5, y: 0.5, drift: -30, float: 5, delay: 0 },
  { art: "usdy", size: 0.16, x: 0.18, y: 0.22, drift: -70, float: 8, delay: 1 },
  { art: "spark", size: 0.12, x: 0.82, y: 0.2, drift: -90, float: 4, delay: 2, twinkle: 1800 },
  { art: "spark", size: 0.09, x: 0.14, y: 0.62, drift: -60, float: 4, delay: 3, twinkle: 2300 },
  { art: "spark", size: 0.07, x: 0.88, y: 0.46, drift: -110, float: 3, delay: 4, twinkle: 1500 }
];

export const EARNING_DISC = { size: 0.72, x: 0.5, y: 0.5 };

export const EARNING_PILL = { x: 0.74, y: 0.8, startMs: 450, breatheMs: 2400 };
