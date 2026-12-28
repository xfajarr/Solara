import { Pressable, StyleSheet } from "react-native";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => [styles.chip, on && styles.on, pressed && styles.pressed]}>
      <Txt weight="medium" tone={on ? color.surface : color.ink}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minWidth: 52, minHeight: 44, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: color.edge, borderRadius: radius.full, backgroundColor: color.glass },
  on: { borderColor: color.ink, backgroundColor: color.ink },
  pressed: { transform: [{ scale: 0.96 }] }
});
