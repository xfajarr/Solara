import { Animated, StyleSheet, View } from "react-native";
import { IntroCoin } from "@/components/IntroCoin";
import type { IntroCoinName } from "@/components/IntroCoin";
import type { Travel } from "@/components/IntroSlide";

type Placed = { name: IntroCoinName; size: number; left: number; top: number; drift: number };

const CLUSTER = { width: 224, height: 200 };

const COINS: Placed[] = [
  { name: "usdy", size: 80, left: 136, top: 0, drift: -28 },
  { name: "cetes", size: 72, left: 128, top: 118, drift: -56 },
  { name: "gold", size: 96, left: 12, top: 48, drift: -90 }
];

export function IntroAssets({ travel }: { travel: Travel }) {
  return (
    <View style={CLUSTER}>
      {COINS.map(({ name, size, left, top, drift }) => (
        <Animated.View key={name} style={[styles.coin, { left, top, transform: [{ translateX: Animated.multiply(travel, drift) }] }]}>
          <IntroCoin name={name} size={size} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  coin: { position: "absolute" }
});
