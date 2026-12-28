import { Pressable, StyleSheet } from "react-native";
import { Txt } from "@/components/Txt";

export function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Txt size={15} weight="medium" style={styles.label}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, alignSelf: "center", justifyContent: "center", paddingHorizontal: 8 },
  label: { textDecorationLine: "underline" },
  pressed: { opacity: 0.6 }
});
