import { StyleSheet, View, useWindowDimensions } from "react-native";
import { IntroCoin } from "@/components/IntroCoin";
import type { IntroCoinName } from "@/components/IntroCoin";
import { Txt } from "@/components/Txt";
import { Word } from "@/components/Word";
import { color, fluid, radius, shadow } from "@/theme";

type PickProps = { coin: IntroCoinName; text: string; size: number; hero?: boolean };

function Pick({ coin, text, size, hero = false }: PickProps) {
  return (
    <View style={[styles.pick, hero && styles.hero, { minHeight: size * 1.5, paddingHorizontal: size * 0.36, gap: size * 0.22, borderRadius: size * 0.42 }]}>
      <IntroCoin name={coin} size={size} />
      <Txt size={size} weight="medium" track={-0.05} tone={hero ? color.surface : color.ink} numberOfLines={1}>{text}</Txt>
    </View>
  );
}

export function IntroSentence() {
  const size = fluid(useWindowDimensions().width, 0.072, 24, 32);
  return (
    <View accessible accessibilityLabel="I want Gold with 50 USDC" style={styles.card}>
      <View style={styles.line}>
        <Word size={size}>I want</Word>
        <Pick hero coin="gold" text="Gold" size={size} />
      </View>
      <View style={styles.line}>
        <Word size={size}>with</Word>
        <Pick coin="usdc" text="50 USDC" size={size} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: "stretch", gap: 12, marginHorizontal: 16, paddingVertical: 24, paddingHorizontal: 18, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 8 },
  pick: { flexDirection: "row", alignItems: "center", backgroundColor: color.surface, boxShadow: shadow.card },
  hero: { backgroundColor: color.ink, boxShadow: shadow.hero }
});
