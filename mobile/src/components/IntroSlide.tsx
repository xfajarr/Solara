import type { ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import type { Animated } from "react-native";
import { Txt } from "@/components/Txt";
import { GUTTER, color, fluid, radius } from "@/theme";

export type Travel = Animated.Value | Animated.AnimatedInterpolation<number>;

const LEADING = 1.12;
const PANEL_SHARE = 0.55;

type IntroSlideProps = { title: string; line: string; panel: string; children: ReactNode };

export function IntroSlide({ title, line, panel, children }: IntroSlideProps) {
  const { width, height } = useWindowDimensions();
  const titleSize = fluid(width, 0.08, 28, 34);
  const lineSize = fluid(width, 0.043, 15, 18);
  return (
    <View style={[styles.slide, { width }]}>
      <View style={[styles.panel, { maxHeight: height * PANEL_SHARE, backgroundColor: panel }]}>{children}</View>
      <View style={[styles.copy, { minHeight: titleSize * LEADING * 2 + lineSize * 2 }]}>
        <Txt size={titleSize} weight="semibold" track={-0.05} accessibilityRole="header" textBreakStrategy="balanced" style={{ lineHeight: titleSize * LEADING }}>{title}</Txt>
        <Txt size={lineSize} tone={color.muted}>{line}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { gap: 24, paddingHorizontal: GUTTER },
  panel: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: radius.sheet },
  copy: { gap: 10 }
});
