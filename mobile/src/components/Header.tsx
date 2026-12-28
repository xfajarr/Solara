import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { SlidingPills } from "@/components/SlidingPills";
import { useSession } from "@/session";
import type { Mode } from "@/session";
import { color, radius, shadow } from "@/theme";

const MODES: { id: Mode; label: string }[] = [{ id: "lite", label: "Easy" }, { id: "pro", label: "Pro" }];

export function Header() {
  const { mode, setMode } = useSession();
  return (
    <View style={styles.header}>
      <Svg viewBox="0 0 96 96" width={36} height={36} accessibilityRole="image" accessibilityLabel="Solara">
        <Path fill={color.ink} d="M84.64 53.15A37 37 0 1 1 65.37 15.33L61.14 23.28A28 28 0 1 0 75.73 51.90Z" />
        <Circle fill={color.ink} cx={48} cy={48} r={20} />
      </Svg>
      <View style={styles.modes}>
        <SlidingPills
          role="button" pills={MODES} active={mode === "pro" ? 1 : 0} onPick={(index) => setMode(MODES[index].id)}
          itemStyle={styles.mode} thumbStyle={styles.thumb} activeTint={color.ink} textSize={14}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44, marginBottom: 28 },
  modes: { padding: 3, borderRadius: radius.full, backgroundColor: color.glass },
  mode: { width: 62, minHeight: 34 },
  thumb: { backgroundColor: color.surface, boxShadow: shadow.pill }
});
