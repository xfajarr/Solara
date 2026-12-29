import { StyleSheet, TextInput } from "react-native";
import type { TextInputProps } from "react-native";
import { color, font, radius } from "@/theme";

export function Field({ label, ...rest }: TextInputProps & { label: string }) {
  return (
    <TextInput
      accessibilityLabel={label} placeholder={label} placeholderTextColor={color.muted} selectionColor={color.accent}
      autoCapitalize="none" autoCorrect={false} spellCheck={false} {...rest} style={styles.field}
    />
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 56, paddingHorizontal: 18, borderRadius: radius.tile, backgroundColor: color.tint, color: color.ink, fontFamily: font.regular, fontSize: 16 }
});
