import { router } from "expo-router";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { capitalized, formatPrice, locale } from "~/lib/format";
import type { Market } from "~/lib/markets";
import type { Asset } from "~/lib/stellar/types";
import { Change } from "@/components/Change";
import { Coin } from "@/components/Coin";
import { Spark } from "@/components/Spark";
import { Txt } from "@/components/Txt";
import { assetPath } from "@/lib/paths";
import { color, radius } from "@/theme";

const TREND = { width: 52, height: 28 };

export const MarketRow = memo(function MarketRow({ asset, market }: { asset: Asset; market: Market | undefined }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(assetPath(asset))} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Coin of={asset} size={40} />
      <View style={styles.names}>
        <Txt weight="medium" numberOfLines={1}>{capitalized(asset.want)}</Txt>
        <Txt size={13} tone={color.muted} numberOfLines={1}>{asset.code}</Txt>
      </View>
      <View style={TREND}><Spark values={market?.spark ?? []} falling={(market?.change7d ?? 0) < 0} {...TREND} /></View>
      <View style={styles.figures}>
        <Txt weight="semibold" numberOfLines={1}>{formatPrice(market?.price, locale()).text}</Txt>
        <Change value={market?.change7d} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 62, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.row },
  pressed: { backgroundColor: color.tint },
  names: { flex: 1, gap: 2, marginLeft: 2 },
  figures: { minWidth: 72, alignItems: "flex-end", gap: 1 }
});
