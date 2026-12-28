import { Pressable, StyleSheet } from "react-native";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/Icon";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

export function SmallButton({ label, icon, strong = false, onPress }: { label: string; icon?: IconName; strong?: boolean; onPress: () => void }) {
  const tint = strong ? color.surface : color.ink;
  return (
    <Pressable accessibilityRole="button" hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.button, strong && styles.strong, pressed && styles.pressed]}>
      {icon && <Icon name={icon} size={16} tint={tint} />}
      <Txt size={14} weight="medium" tone={tint}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, minHeight: 36, paddingHorizontal: 14, borderRadius: radius.full, backgroundColor: color.tint },
  strong: { backgroundColor: color.ink },
  pressed: { opacity: 0.6 }
});
