import { router } from "expo-router";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { capitalized, formatPrice, locale } from "~/lib/format";
import type { Market } from "~/lib/markets";
import type { Asset, Shelf } from "~/lib/stellar/types";
import { Change } from "@/components/Change";
import { Coin } from "@/components/Coin";
import { Txt } from "@/components/Txt";
import { assetPath } from "@/lib/paths";
import { color, radius, shadow, shelfColor } from "@/theme";

const WIDEST = 340;
export const PICK_HEIGHT = 176;
export const usePickWidth = () => Math.min(WIDEST, useWindowDimensions().width * 0.8);

export function PickCard({ asset, market, shelf }: { asset: Asset; market: Market | undefined; shelf: Shelf }) {
  const [from, to] = shelfColor[shelf.id].art;
  const id = "art-" + shelf.id;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(assetPath(asset))} style={({ pressed }) => [styles.card, { width: usePickWidth() }, pressed && styles.pressed]}>
      <View style={styles.art}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0.35" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={"url(#" + id + ")"} />
        </Svg>
        <View style={styles.kind}><Txt size={12} weight="semibold">{shelf.title}</Txt></View>
        <Coin of={asset} size={76} />
      </View>
      <View style={styles.body}>
        <Txt weight="semibold" numberOfLines={2}>{capitalized(asset.want)}</Txt>
        <Txt size={26} weight="medium" track={-0.04} numberOfLines={1} adjustsFontSizeToFit style={styles.price}>{formatPrice(market?.price, locale()).text}</Txt>
        <View style={styles.week}>
          <Change value={market?.change7d} />
          {market?.change7d != null && <Txt size={13} tone={color.muted}>this week</Txt>}
        </View>
        <View style={styles.go}><Txt size={14} weight="semibold" tone={color.surface}>{asset.access === "venue" ? "See price" : "Buy"}</Txt></View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", height: PICK_HEIGHT, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  pressed: { transform: [{ scale: 0.98 }] },
  art: { width: "42%", alignItems: "center", justifyContent: "center", borderTopLeftRadius: radius.card, borderBottomLeftRadius: radius.card, overflow: "hidden" },
  kind: { position: "absolute", top: 12, left: 12, paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.full, backgroundColor: "rgba(255, 255, 255, 0.82)" },
  body: { flex: 1, gap: 2, padding: 16 },
  price: { marginTop: 6 },
  week: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  go: { minHeight: 40, marginTop: "auto", alignItems: "center", justifyContent: "center", borderRadius: radius.full, backgroundColor: color.ink }
});
