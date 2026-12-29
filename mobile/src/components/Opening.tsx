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
  const [stage, setStage] = useState<"splash" | "intro" | "gone">("splash");
  const veil = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    readStart().then(setStart);
  }, []);

  const leave = () => {
    Animated.timing(veil, { toValue: 0, duration: LEAVE_MS, useNativeDriver: true }).start(() => setStage("gone"));
  };
  const finishIntro = () => {
    markIntroSeen();
    leave();
  };

  if (stage === "gone") return null;
  return (
    <Animated.View accessibilityViewIsModal needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, styles.veil, { opacity: veil }]}>
      {start && stage === "splash" && <Splash still={start.still} clears={!start.seen} onDone={start.seen ? leave : () => setStage("intro")} />}
      {start && stage === "intro" && <Intro still={start.still} onDone={finishIntro} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  veil: { backgroundColor: color.page }
});
