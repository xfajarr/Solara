import { Animated, StyleSheet } from "react-native";
import { fade } from "@/lib/introMotion";
import type { Stage } from "@/lib/introMotion";
import { EARNING_DISC } from "@/lib/introScenes";
import { color, radius } from "@/theme";

export function IntroDisc({ stage: { side, clock } }: { stage: Stage }) {
  const size = EARNING_DISC.size * side;
  return <Animated.View style={[styles.disc, { width: size, height: size, left: EARNING_DISC.x * side - size / 2, top: EARNING_DISC.y * side - size / 2, opacity: fade(clock, 0) }]} />;
}

const styles = StyleSheet.create({
  disc: { position: "absolute", borderRadius: radius.full, backgroundColor: color.glass }
});
