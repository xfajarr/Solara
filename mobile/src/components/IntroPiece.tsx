import { Animated, StyleSheet } from "react-native";
import { IntroArt } from "@/components/IntroArt";
import { bob, fade, pop, pulse, rise, startOf, useLoop } from "@/lib/introMotion";
import type { Stage } from "@/lib/introMotion";
import type { Piece } from "@/lib/introScenes";

const FLOAT_MS = 2600;
const FLOAT_STEP_MS = 300;
const FLOAT_KINDS = 6;

export function IntroPiece({ piece, stage }: { piece: Piece; stage: Stage }) {
  const { art, x, y, turn = 0, drift, float, delay, twinkle } = piece;
  const { side, clock, travel, lively } = stage;
  const floating = useLoop(FLOAT_MS + FLOAT_STEP_MS * (delay % FLOAT_KINDS), lively);
  const twinkling = useLoop(twinkle ?? FLOAT_MS, lively && twinkle !== undefined);
  const size = piece.size * side;
  const start = startOf(delay);

  return (
    <Animated.View
      style={[styles.piece, {
        left: x * side - size / 2,
        top: y * side - size / 2,
        opacity: Animated.multiply(fade(clock, start), pulse(twinkling, 1, 0.3)),
        transform: [
          { translateX: Animated.multiply(travel, drift) },
          { translateY: Animated.add(rise(clock, start), bob(floating, float)) },
          { scale: Animated.multiply(pop(clock, start, 0.6, 1), pulse(twinkling, 1, 0.6)) },
          { rotate: `${turn}deg` }
        ]
      }]}
    >
      <IntroArt name={art} size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  piece: { position: "absolute" }
});
