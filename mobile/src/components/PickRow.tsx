import { Pressable, StyleSheet, View } from "react-native";
import type { Asset, Source } from "~/lib/stellar/types";
import { Coin } from "@/components/Coin";
import { Icon } from "@/components/Icon";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

type PickRowProps = { of: Asset | Source; label: string; hint: string; selected: boolean; onPress: () => void };

export function PickRow({ of, label, hint, selected, onPress }: PickRowProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [styles.row, (selected || pressed) && styles.on]}>
      <Coin of={of} size={40} />
      <View style={styles.names}>
        <Txt size={17} weight="medium" numberOfLines={1}>{label}</Txt>
        <Txt size={13} tone={color.muted} numberOfLines={1}>{hint}</Txt>
      </View>
      {selected && <Icon name="verified" size={18} tint={color.good} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 58, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.row },
  on: { backgroundColor: color.tint },
  names: { flex: 1, gap: 1 }
});
