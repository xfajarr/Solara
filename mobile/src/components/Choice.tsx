import { Pressable, StyleSheet } from "react-native";
import type { Asset, Source } from "~/lib/stellar/types";
import { Coin } from "@/components/Coin";
import { Icon } from "@/components/Icon";
import { Txt } from "@/components/Txt";
import { color, shadow } from "@/theme";

type ChoiceProps = { of: Asset | Source; text: string; label: string; size: number; hero?: boolean; onPress: () => void };

export function Choice({ of, text, label, size, hero = false, onPress }: ChoiceProps) {
  const tint = hero ? color.surface : color.ink;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.choice, hero && styles.hero, { minHeight: size * 1.5, paddingLeft: size * 0.36, paddingRight: size * 0.28, gap: size * 0.22, borderRadius: size * 0.42 }, pressed && styles.pressed]}
    >
      <Coin of={of} size={size * 0.85} />
      <Txt size={size} weight="medium" track={-0.05} tone={tint} numberOfLines={1} style={[styles.text, { paddingRight: size * 0.05 }]}>{text}</Txt>
      <Icon name="down" size={size * 0.5} tint={tint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: "row", alignItems: "center", flexShrink: 1, backgroundColor: color.surface, boxShadow: shadow.card },
  hero: { backgroundColor: color.ink, boxShadow: shadow.hero },
  text: { flexShrink: 1 },
  pressed: { transform: [{ scale: 0.98 }] }
});
