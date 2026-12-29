import { Animated, StyleSheet, View } from "react-native";
import { MarkArc } from "@/components/Mark";
import { HALO } from "@/lib/introScenes";
import { radius } from "@/theme";

export function IntroHalo({ side, spin }: { side: number; spin: Animated.Value }) {
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <View style={styles.clip}>
      <Animated.View style={{ opacity: HALO.opacity, transform: [{ rotate }] }}><MarkArc size={side * HALO.size} /></Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", overflow: "hidden", borderRadius: radius.sheet }
});
