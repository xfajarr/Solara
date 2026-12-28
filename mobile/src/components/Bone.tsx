import { useEffect, useRef } from "react";
import { Animated } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";

const PULSE_MS = 650;

export function Bone({ style }: { style: StyleProp<ViewStyle> }) {
  const pulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const step = (toValue: number) => Animated.timing(pulse, { toValue, duration: PULSE_MS, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1), step(0.5)]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return <Animated.View style={[{ borderRadius: 12, backgroundColor: "rgba(23, 19, 14, 0.1)", opacity: pulse }, style]} />;
}
