import { useState } from "react";
import type { ReactNode } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { IntroHalo } from "@/components/IntroHalo";
import { Txt } from "@/components/Txt";
import { fade, rise, useClock } from "@/lib/introMotion";
import type { Motion, Stage } from "@/lib/introMotion";
import { GUTTER, color, fluid, radius } from "@/theme";

const LEADING = 1.12;
const PANEL_SHARE = 0.55;
const LINE_MS = 80;

export type SlideMotion = { active: boolean; still: boolean; travel: Motion; spin: Animated.Value };

type IntroSlideProps = { title: string; line: string; panel: string; motion: SlideMotion; children: (stage: Stage) => ReactNode };

export function IntroSlide({ title, line, panel, motion, children }: IntroSlideProps) {
  const { active, still, travel, spin } = motion;
  const { width, height } = useWindowDimensions();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const clock = useClock(active, still);
  const side = Math.min(room.width, room.height);
  const titleSize = fluid(width, 0.08, 28, 34);
  const lineSize = fluid(width, 0.043, 15, 18);
  return (
    <View style={[styles.slide, { width }]}>
      <View style={[styles.panel, { maxHeight: height * PANEL_SHARE, backgroundColor: panel }]} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout)}>
        {side > 0 && (
          <>
            <IntroHalo side={side} spin={spin} />
            <View style={{ width: side, height: side }}>{children({ side, panelWidth: room.width, clock, travel, lively: active && !still })}</View>
          </>
        )}
      </View>
      <View style={[styles.copy, { minHeight: titleSize * LEADING * 2 + lineSize * 2 }]}>
        <Animated.View style={{ opacity: fade(clock, 0), transform: [{ translateY: rise(clock, 0) }] }}>
          <Txt size={titleSize} weight="semibold" track={-0.05} accessibilityRole="header" textBreakStrategy="balanced" style={{ lineHeight: titleSize * LEADING }}>{title}</Txt>
        </Animated.View>
        <Animated.View style={{ opacity: fade(clock, LINE_MS), transform: [{ translateY: rise(clock, LINE_MS) }] }}>
          <Txt size={lineSize} tone={color.muted}>{line}</Txt>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { gap: 24, paddingHorizontal: GUTTER },
  panel: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: radius.sheet },
  copy: { gap: 10 }
});
