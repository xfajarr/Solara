import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/Icon";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

type CtaProps = { label: string; icon?: IconName; small?: boolean; busy?: boolean; disabled?: boolean; onPress: () => void };

export function Cta({ label, icon, small = false, busy = false, disabled = false, onPress }: CtaProps) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [styles.cta, small && styles.small, disabled && styles.off, pressed && styles.pressed]}
    >
      {busy && <ActivityIndicator size="small" color={color.surface} />}
      {icon && !busy && <Icon name={icon} size={20} tint={color.surface} />}
      <Txt size={small ? 14 : 19} weight={small ? "semibold" : "medium"} track={-0.02} tone={color.surface} numberOfLines={1}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cta: { flexDirection: "row", alignSelf: "stretch", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 60, paddingHorizontal: 12, borderRadius: radius.full, backgroundColor: color.ink },
  small: { minHeight: 40, gap: 6 },
  off: { opacity: 0.45 },
  pressed: { opacity: 0.7 }
});
