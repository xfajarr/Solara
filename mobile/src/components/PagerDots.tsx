import { Animated, StyleSheet, View } from "react-native";
import { color, radius } from "@/theme";

const DOT = 8;
const PILL = 24;
const STEP = DOT + 8;

type PagerDotsProps = { count: number; width: number; scrollX: Animated.Value };

export function PagerDots({ count, width, scrollX }: PagerDotsProps) {
  const last = count - 1;
  const pillX = scrollX.interpolate({ inputRange: [0, last * width], outputRange: [0, last * STEP], extrapolate: "clamp" });
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.row, { width: last * STEP + PILL }]}>
      {Array.from({ length: count }, (_, index) => {
        const shift = scrollX.interpolate({ inputRange: [(index - 1) * width, index * width], outputRange: [PILL - DOT, 0], extrapolate: "clamp" });
        return <Animated.View key={index} style={[styles.dot, { left: index * STEP, transform: [{ translateX: shift }] }]} />;
      })}
      <Animated.View style={[styles.pill, { transform: [{ translateX: pillX }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: DOT, alignSelf: "center" },
  dot: { position: "absolute", width: DOT, height: DOT, borderRadius: radius.full, backgroundColor: color.edge },
  pill: { position: "absolute", left: 0, width: PILL, height: DOT, borderRadius: radius.full, backgroundColor: color.ink }
});
