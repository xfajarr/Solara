import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { capitalized, formatEarned, formatPercent, locale } from "~/lib/format";
import type { Source } from "~/lib/stellar/types";
import type { EarnVenue } from "~/lib/stellar/venues";
import { Coin } from "@/components/Coin";
import { Cta } from "@/components/Cta";
import { PlaceCoin } from "@/components/PlaceCoin";
import { Spark } from "@/components/Spark";
import { Txt } from "@/components/Txt";
import type { Way } from "@/lib/pools";
import { assetPath } from "@/lib/paths";
import { color, radius, shadow } from "@/theme";

const TREND_HEIGHT = 52;

type WayCardProps = { way: Way; source: Source; amount: string | null; onDeposit: ((venue: EarnVenue) => void) | null };

export function WayCard({ way, source, amount, onDeposit }: WayCardProps) {
  const [width, setWidth] = useState(0);
  const { asset, venue } = way;

  return (
    <View style={styles.card} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.coin}>{asset ? <Coin of={asset} size={56} /> : <PlaceCoin place={way.place} source={source} size={56} />}</View>
      <Txt size={15} weight="semibold" numberOfLines={2} style={styles.centred}>{asset ? capitalized(asset.want) : source.code + " on " + way.place}</Txt>
      <Txt size={13} tone={color.muted} numberOfLines={1}>{asset ? asset.code + " by " + way.place : way.name}</Txt>
      <Txt size={30} weight="medium" track={-0.04} tone={color.good} style={styles.rate}>{formatPercent(way.rate, locale())}</Txt>
      <Txt size={13} tone={color.muted}>{venue?.kind === "vault" ? "target a year" : "a year"}</Txt>
      {amount && <Txt size={13} tone={color.muted}>You'd earn <Txt size={13} weight="semibold" tone={color.good}>{formatEarned(Number(amount) * way.rate / 100, source, locale())}</Txt></Txt>}
      <View style={styles.trend}><Spark values={way.spark} width={width} height={TREND_HEIGHT} falling={false} filled /></View>
      <View style={styles.go}>
        {asset && <Cta small label="Buy" onPress={() => router.push(assetPath(asset))} />}
        {venue && onDeposit && <Cta small label="Deposit" disabled={!amount} onPress={() => onDeposit(venue)} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexGrow: 1, flexBasis: "45%", maxWidth: "50%", alignItems: "center", gap: 2, paddingTop: 20, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  coin: { marginBottom: 12 },
  centred: { textAlign: "center", paddingHorizontal: 12 },
  rate: { marginTop: 10 },
  trend: { height: TREND_HEIGHT, marginTop: 10 },
  go: { alignSelf: "stretch", marginTop: "auto", padding: 12 }
});
