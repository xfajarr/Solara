import { StyleSheet, TextInput, View } from "react-native";
import { Icon } from "@/components/Icon";
import { color, font, radius } from "@/theme";

export function SearchField({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (text: string) => void }) {
  return (
    <View style={styles.field}>
      <Icon name="search" size={22} tint={color.muted} />
      <TextInput
        style={styles.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={color.muted}
        accessibilityLabel="Search assets" autoCapitalize="none" autoCorrect={false} returnKeyType="search" selectionColor={color.accent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 50, paddingHorizontal: 18, borderRadius: radius.full, backgroundColor: color.tint },
  input: { flex: 1, height: 50, padding: 0, color: color.ink, fontFamily: font.regular, fontSize: 16 }
});
