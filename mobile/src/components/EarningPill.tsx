import { Animated, StyleSheet, View } from "react-native";
import { Txt } from "@/components/Txt";
import { fade, pop, pulse, useLoop } from "@/lib/introMotion";
import type { Stage } from "@/lib/introMotion";
import { EARNING_PILL } from "@/lib/introScenes";
import { color, radius } from "@/theme";

const PLACE = { width: 160, height: 48 };

export function EarningPill({ stage: { side, clock, lively } }: { stage: Stage }) {
  const { x, y, startMs, breatheMs } = EARNING_PILL;
  const breathing = useLoop(breatheMs, lively);
  return (
    <View style={[styles.place, { left: x * side - PLACE.width / 2, top: y * side - PLACE.height / 2 }]}>
      <Animated.View style={[styles.pill, { opacity: fade(clock, startMs), transform: [{ scale: Animated.multiply(pop(clock, startMs, 0.6, 1), pulse(breathing, 1, 1.06)) }] }]}>
        <View style={styles.dot} />
        <Txt size={16} weight="semibold" tone={color.surface}>Earning</Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { ...PLACE, position: "absolute", alignItems: "center", justifyContent: "center" },
  pill: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 8, paddingHorizontal: 15, borderRadius: radius.full, backgroundColor: color.good },
  dot: { width: 7, height: 7, borderRadius: radius.full, backgroundColor: color.surface }
});
