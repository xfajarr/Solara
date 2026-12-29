import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet } from "react-native";
import { Intro } from "@/components/Intro";
import { Splash } from "@/components/Splash";
import { introSeen, markIntroSeen } from "@/lib/intro";
import { color } from "@/theme";

const LEAVE_MS = 250;

type Start = { seen: boolean; still: boolean };

async function readStart(): Promise<Start> {
  const [seen, still] = await Promise.all([introSeen(), AccessibilityInfo.isReduceMotionEnabled().catch(() => false)]);
  return { seen, still };
}

export function Opening() {
  const [start, setStart] = useState<Start | null>(null);
  const [stage, setStage] = useState<"splash" | "reveal" | "intro" | "gone">("splash");
  const veil = useRef(new Animated.Value(1)).current;
  const cover = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    readStart().then(setStart);
  }, []);

  const leave = () => {
    Animated.timing(veil, { toValue: 0, duration: LEAVE_MS, useNativeDriver: true }).start(() => setStage("gone"));
  };
  const reveal = () => {
    setStage("reveal");
    Animated.timing(cover, { toValue: 0, duration: LEAVE_MS, useNativeDriver: true }).start(() => setStage("intro"));
  };
  const finishIntro = () => {
    markIntroSeen();
    leave();
  };

  if (stage === "gone") return null;
  return (
    <Animated.View accessibilityViewIsModal needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, styles.veil, { opacity: veil }]}>
      {start && !start.seen && <Intro live={stage !== "splash"} still={start.still} onDone={finishIntro} />}
      {start && stage !== "intro" && (
        <Animated.View needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, styles.veil, { opacity: cover }]}>
          <Splash still={start.still} onDone={start.seen ? leave : reveal} />
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  veil: { backgroundColor: color.page }
});
