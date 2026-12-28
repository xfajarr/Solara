import { StyleSheet, View } from "react-native";
import { SmallButton } from "@/components/SmallButton";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

export function Problem({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <View style={styles.row} accessibilityRole="alert">
      <Txt size={15} weight="medium" tone={color.bad} style={styles.text}>{text}</Txt>
      <SmallButton label="Try again" strong onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingLeft: 16, paddingRight: 10, borderRadius: radius.tile, backgroundColor: color.surface },
  text: { flex: 1 }
});
