import { useEffect, useEffectEvent, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { MarkArc, MarkCore } from "@/components/Mark";
import { Txt } from "@/components/Txt";

const MARK = 96;
const ENTER_MS = 850;
const HOLD_MS = 350;
const CLEAR_MS = 180;

type SplashProps = { still: boolean; clears: boolean; onDone: () => void };

export function Splash({ still, clears, onDone }: SplashProps) {
  const start = still ? 1 : 0;
  const core = useRef(new Animated.Value(start)).current;
  const enter = useRef(new Animated.Value(start)).current;
  const shown = useRef(new Animated.Value(1)).current;
  const done = useEffectEvent(onDone);

  useEffect(() => {
    const steps = [
      Animated.parallel([
        Animated.spring(core, { toValue: 1, stiffness: 220, damping: 16, mass: 1, useNativeDriver: true }),
        Animated.timing(enter, { toValue: 1, duration: ENTER_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true })
      ]),
      Animated.delay(HOLD_MS)
    ];
    if (clears) steps.push(Animated.timing(shown, { toValue: 0, duration: CLEAR_MS, useNativeDriver: true }));
    const animation = Animated.sequence(steps);
    animation.start(({ finished }) => {
      if (finished) done();
    });
    return () => animation.stop();
  }, [clears, core, enter, shown]);

  const arcOpacity = enter.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: "clamp" });
  const arcTurn = enter.interpolate({ inputRange: [0, 1], outputRange: ["-120deg", "0deg"] });
  const wordOpacity = enter.interpolate({ inputRange: [0.88, 1], outputRange: [0, 1], extrapolate: "clamp" });
  const wordRise = enter.interpolate({ inputRange: [0.88, 1], outputRange: [14, 0], extrapolate: "clamp" });

  return (
    <Animated.View accessible accessibilityLabel="Solara" style={[styles.splash, { opacity: shown }]}>
      <View style={styles.mark}>
        <Animated.View style={[styles.layer, { opacity: arcOpacity, transform: [{ rotate: arcTurn }] }]}><MarkArc size={MARK} /></Animated.View>
        <Animated.View style={[styles.layer, { transform: [{ scale: core }] }]}><MarkCore size={MARK} /></Animated.View>
      </View>
      <Animated.View style={{ opacity: wordOpacity, transform: [{ translateY: wordRise }] }}>
        <Txt size={30} weight="semibold" track={-0.05}>Solara</Txt>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  mark: { width: MARK, height: MARK },
  layer: { position: "absolute", top: 0, left: 0, width: MARK, height: MARK }
});
