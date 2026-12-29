import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Cta } from "@/components/Cta";
import { EarningPill } from "@/components/EarningPill";
import { IntroDisc } from "@/components/IntroDisc";
import { IntroPieces } from "@/components/IntroPieces";
import { IntroSentence } from "@/components/IntroSentence";
import { IntroSlide } from "@/components/IntroSlide";
import type { SlideMotion } from "@/components/IntroSlide";
import { PagerDots } from "@/components/PagerDots";
import { TextButton } from "@/components/TextButton";
import { useLoop } from "@/lib/introMotion";
import { ASSETS_PIECES, EARNING_PIECES, HALO, SENTENCE_BACK, SENTENCE_FRONT } from "@/lib/introScenes";
import { GUTTER, shelfColor } from "@/theme";

const SLIDES = 3;
const SETTLED = 0.02;

type IntroProps = { live: boolean; still: boolean; onDone: () => void };

export function Intro({ live, still, onDone }: IntroProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pager = useRef<ScrollViewInstance>(null);
  const rest = useRef(new Animated.Value(0)).current;
  const scrollX = useRef(new Animated.Value(0)).current;
  const spin = useLoop(HALO.turnMs, live && !still);
  const [page, setPage] = useState(0);
  const [settledPage, setSettledPage] = useState(0);
  const last = page === SLIDES - 1;

  useEffect(() => {
    const id = scrollX.addListener(({ value }) => {
      const place = value / width;
      const nearest = Math.min(SLIDES - 1, Math.max(0, Math.round(place)));
      setPage(nearest);
      if (Math.abs(place - nearest) < SETTLED) setSettledPage(nearest);
    });
    return () => scrollX.removeListener(id);
  }, [scrollX, width]);

  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true }), [scrollX]);
  const next = () => pager.current?.scrollTo({ x: (page + 1) * width, animated: !still });
  const motionOf = (index: number): SlideMotion => ({
    active: live && (index === page || index === settledPage),
    still,
    spin,
    travel: still ? rest : scrollX.interpolate({ inputRange: [(index - 1) * width, index * width, (index + 1) * width], outputRange: [-1, 0, 1], extrapolate: "clamp" })
  });

  return (
    <View style={[styles.intro, { paddingTop: insets.top, paddingBottom: Math.max(16, insets.bottom + 8) }]}>
      <View style={styles.top}>{!last && <TextButton label="Skip" onPress={onDone} />}</View>
      <Animated.ScrollView ref={pager} horizontal pagingEnabled bounces={false} overScrollMode="never" showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll} style={styles.pager}>
        <IntroSlide title="Real assets, in your pocket" line="Treasury bonds, gold and dollars that earn." panel={shelfColor.metals.art[0]} motion={motionOf(0)}>
          {(stage) => <IntroPieces pieces={ASSETS_PIECES} stage={stage} />}
        </IntroSlide>
        <IntroSlide title="Say what you want" line="One sentence. We find the best price." panel={shelfColor.dollars.art[0]} motion={motionOf(1)}>
          {(stage) => (
            <>
              <IntroPieces pieces={SENTENCE_BACK} stage={stage} />
              <IntroSentence stage={stage} />
              <IntroPieces pieces={SENTENCE_FRONT} stage={stage} />
            </>
          )}
        </IntroSlide>
        <IntroSlide title="Put it to work" line="Earn on what you hold, take it out any time." panel={shelfColor.bonds.art[1]} motion={motionOf(2)}>
          {(stage) => (
            <>
              <IntroDisc stage={stage} />
              <IntroPieces pieces={EARNING_PIECES} stage={stage} />
              <EarningPill stage={stage} />
            </>
          )}
        </IntroSlide>
      </Animated.ScrollView>
      <View style={styles.foot}>
        <PagerDots count={SLIDES} width={width} scrollX={scrollX} />
        <Cta label={last ? "Get started" : "Next"} onPress={last ? onDone : next} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { flex: 1 },
  top: { flexDirection: "row", justifyContent: "flex-end", height: 52, paddingHorizontal: GUTTER - 8 },
  pager: { flex: 1 },
  foot: { gap: 20, paddingTop: 12, paddingHorizontal: GUTTER }
});
