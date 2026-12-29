import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Cta } from "@/components/Cta";
import { IntroAssets } from "@/components/IntroAssets";
import { IntroEarning } from "@/components/IntroEarning";
import { IntroSentence } from "@/components/IntroSentence";
import { IntroSlide } from "@/components/IntroSlide";
import { PagerDots } from "@/components/PagerDots";
import { TextButton } from "@/components/TextButton";
import { GUTTER, shelfColor } from "@/theme";

const APPEAR_MS = 250;
const SLIDES = 3;

export function Intro({ still, onDone }: { still: boolean; onDone: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pager = useRef<ScrollViewInstance>(null);
  const appear = useRef(new Animated.Value(0)).current;
  const rest = useRef(new Animated.Value(0)).current;
  const scrollX = useRef(new Animated.Value(0)).current;
  const [page, setPage] = useState(0);
  const last = page === SLIDES - 1;

  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: APPEAR_MS, useNativeDriver: true }).start();
  }, [appear]);

  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: true,
    listener: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      setPage(Math.min(SLIDES - 1, Math.max(0, Math.round(nativeEvent.contentOffset.x / width))));
    }
  }), [scrollX, width]);

  const travel = still ? rest : scrollX.interpolate({ inputRange: [0, width], outputRange: [0, 1], extrapolate: "clamp" });
  const next = () => pager.current?.scrollTo({ x: (page + 1) * width, animated: !still });

  return (
    <Animated.View style={[styles.intro, { opacity: appear, paddingTop: insets.top, paddingBottom: Math.max(16, insets.bottom + 8) }]}>
      <View style={styles.top}>{!last && <TextButton label="Skip" onPress={onDone} />}</View>
      <Animated.ScrollView ref={pager} horizontal pagingEnabled bounces={false} overScrollMode="never" showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll} style={styles.pager}>
        <IntroSlide title="Real assets, in your pocket" line="Treasury bonds, gold and dollars that earn." panel={shelfColor.metals.art[0]}>
          <IntroAssets travel={travel} />
        </IntroSlide>
        <IntroSlide title="Say what you want" line="One sentence. We find the best price." panel={shelfColor.dollars.art[0]}>
          <IntroSentence />
        </IntroSlide>
        <IntroSlide title="Put it to work" line="Earn on what you hold, take it out any time." panel={shelfColor.bonds.art[1]}>
          <IntroEarning />
        </IntroSlide>
      </Animated.ScrollView>
      <View style={styles.foot}>
        <PagerDots count={SLIDES} width={width} scrollX={scrollX} />
        <Cta label={last ? "Get started" : "Next"} onPress={last ? onDone : next} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  intro: { flex: 1 },
  top: { flexDirection: "row", justifyContent: "flex-end", height: 52, paddingHorizontal: GUTTER - 8 },
  pager: { flex: 1 },
  foot: { gap: 20, paddingTop: 12, paddingHorizontal: GUTTER }
});
