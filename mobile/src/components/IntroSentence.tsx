import type { ReactNode } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { IntroArt } from "@/components/IntroArt";
import type { IntroArtName } from "@/components/IntroArt";
import { Txt } from "@/components/Txt";
import { Word } from "@/components/Word";
import { fade, pop, rise } from "@/lib/introMotion";
import type { Stage } from "@/lib/introMotion";
import { SENTENCE_CARD } from "@/lib/introScenes";
import { color, fluid, radius, shadow } from "@/theme";

type Clock = Stage["clock"];
type PickProps = { art: IntroArtName; text: string; size: number; hero?: boolean; clock: Clock; startMs: number };

function Pick({ art, text, size, hero = false, clock, startMs }: PickProps) {
  return (
    <Animated.View
      style={[styles.pick, hero && styles.hero, { minHeight: size * 1.5, paddingHorizontal: size * 0.36, gap: size * 0.22, borderRadius: size * 0.42, opacity: fade(clock, startMs), transform: [{ scale: pop(clock, startMs, 0.7, 1) }] }]}
    >
      <IntroArt name={art} size={size} />
      <Txt size={size} weight="medium" track={-0.05} tone={hero ? color.surface : color.ink} numberOfLines={1}>{text}</Txt>
    </Animated.View>
  );
}

function Appear({ clock, startMs, children }: { clock: Clock; startMs: number; children: ReactNode }) {
  return <Animated.View style={{ opacity: fade(clock, startMs) }}>{children}</Animated.View>;
}

export function IntroSentence({ stage }: { stage: Stage }) {
  const { side, panelWidth, clock } = stage;
  const { panelShare, startMs, wantMs, goldMs, withMs, usdcMs } = SENTENCE_CARD;
  const size = fluid(useWindowDimensions().width, 0.072, 24, 32);
  const width = panelWidth * panelShare;
  return (
    <View style={[styles.place, { left: (side - width) / 2, width }]}>
      <Animated.View accessible accessibilityLabel="I want Gold with 50 USDC" style={[styles.card, { opacity: fade(clock, startMs), transform: [{ translateY: rise(clock, startMs) }, { scale: pop(clock, startMs, 0.6, 1) }] }]}>
        <View style={styles.line}>
          <Appear clock={clock} startMs={wantMs}><Word size={size}>I want</Word></Appear>
          <Pick hero art="gold" text="Gold" size={size} clock={clock} startMs={goldMs} />
        </View>
        <View style={styles.line}>
          <Appear clock={clock} startMs={withMs}><Word size={size}>with</Word></Appear>
          <Pick art="usdc" text="50 USDC" size={size} clock={clock} startMs={usdcMs} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: "absolute", top: 0, bottom: 0, justifyContent: "center" },
  card: { gap: 12, paddingVertical: 24, paddingHorizontal: 18, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 8 },
  pick: { flexDirection: "row", alignItems: "center", backgroundColor: color.surface, boxShadow: shadow.card },
  hero: { backgroundColor: color.ink, boxShadow: shadow.hero }
});
