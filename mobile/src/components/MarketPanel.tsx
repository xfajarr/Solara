import { StyleSheet, View } from "react-native";
import { formatPrice, formatUsd, locale } from "~/lib/format";
import { PRICE_FROM, marketId } from "~/lib/markets";
import type { Asset } from "~/lib/stellar/types";
import { Bone } from "@/components/Bone";
import { Change } from "@/components/Change";
import { Problem } from "@/components/Problem";
import { Spark } from "@/components/Spark";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color, radius, shadow } from "@/theme";

const PADDING = 20;
const CHART_HEIGHT = 170;

export function MarketPanel({ asset, width }: { asset: Asset; width: number }) {
  const { markets } = useSession();
  const market = markets.data?.get(marketId(asset));
  const waiting = markets.status === "loading" && !markets.data;
  const facts = [
    { label: "Size on Stellar", value: formatUsd(market?.marketCap, locale()) },
    { label: "Traded this week", value: formatUsd(market?.volume7d, locale()) },
    { label: "Wallets holding it", value: market?.holders != null ? new Intl.NumberFormat(locale()).format(market.holders) : "—" },
    ...(market?.source ? [{ label: "Price from", value: PRICE_FROM[market.source] }] : [])
  ];

  if (markets.status === "error" && !markets.data) return <View style={styles.problem}><Problem text="Couldn't load the price." onRetry={markets.reload} /></View>;
  return (
    <>
      <View style={styles.panel}>
        {waiting ? <Bone style={styles.priceBone} /> : (
          <View style={styles.price}>
            <Txt size={34} weight="medium" track={-0.04}>{formatPrice(market?.price, locale()).text}</Txt>
            <Change value={market?.change7d} size={15} />
            {market?.change7d != null && <Txt size={15} tone={color.muted}>this week</Txt>}
          </View>
        )}
        {waiting
          ? <Bone style={styles.chartBone} />
          : market && <Spark values={market.spark} width={width - PADDING * 2} height={CHART_HEIGHT} falling={(market.change7d ?? 0) < 0} filled />}
      </View>
      <View style={styles.facts}>
        {facts.map((fact) => (
          <View key={fact.label} style={styles.fact}>
            <Txt size={13} tone={color.muted}>{fact.label}</Txt>
            {waiting ? <Bone style={styles.factBone} /> : <Txt size={18} weight="semibold" track={-0.02} numberOfLines={1} adjustsFontSizeToFit>{fact.value}</Txt>}
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  problem: { marginBottom: 26 },
  panel: { gap: 14, padding: PADDING, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  price: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 },
  priceBone: { width: 150, height: 40 },
  chartBone: { height: CHART_HEIGHT },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14, marginBottom: 26 },
  fact: { flexGrow: 1, flexBasis: "45%", gap: 3, paddingVertical: 14, paddingHorizontal: 16, borderRadius: radius.tile, backgroundColor: "rgba(255, 255, 255, 0.7)" },
  factBone: { width: 70, height: 22 }
});
