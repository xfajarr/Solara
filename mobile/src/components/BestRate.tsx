import { router } from "expo-router";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { formatEarned, formatPercent, formatUsd, locale } from "~/lib/format";
import { Bone } from "@/components/Bone";
import { Coin } from "@/components/Coin";
import { Cta } from "@/components/Cta";
import { EarnCard } from "@/components/EarnCard";
import { PlaceCoin } from "@/components/PlaceCoin";
import { PlayWalletButton } from "@/components/PlayWalletButton";
import { Txt } from "@/components/Txt";
import { WayCard } from "@/components/WayCard";
import { Problem } from "@/components/Problem";
import { useRemote } from "@/hooks/useRemote";
import { assetPath } from "@/lib/paths";
import { loadPools, waysToEarn } from "@/lib/pools";
import { useSession } from "@/session";
import { color, fluid } from "@/theme";

const RATES_MS = 50000;

export function BestRate() {
  const { catalog, source, amount } = useSession();
  const { width } = useWindowDimensions();
  const pools = useRemote("pools", loadPools, { timeoutMs: RATES_MS });
  const size = fluid(width, 0.066, 24, 30);

  if (!pools.data) {
    if (pools.status === "error") return <Problem text="Couldn't load the rates." onRetry={pools.reload} />;
    return <EarnCard coin={<Coin of={source} size={64} />} label="Looking for the best rate"><Bone style={styles.bone} /></EarnCard>;
  }

  const { best, others } = waysToEarn(pools.data, source.code, catalog.assets);
  const bestAsset = best?.asset;
  const line = best && [formatPercent(best.rate, locale()) + (best.venue?.kind === "vault" ? " target" : ""), best.place, formatUsd(best.size, locale()) + " inside", ...(best.rewards ? ["partly reward tokens"] : [])].join(" · ");
  return (
    <>
      {best ? (
        <EarnCard
          coin={bestAsset ? <Coin of={bestAsset} size={64} /> : <PlaceCoin place={best.place} source={source} size={64} />}
          label={amount ? "You could earn about" : "Best rate right now"}
          action={bestAsset ? <Cta label={"Buy " + bestAsset.want} onPress={() => router.push(assetPath(bestAsset))} /> : <PlayWalletButton />}
        >
          <Txt size={size} weight="medium" track={-0.05} tone={color.good}>{amount ? formatEarned(Number(amount) * best.rate / 100, source, locale()) : formatPercent(best.rate, locale())} a year</Txt>
          <Txt size={14} tone={color.muted}>{line}</Txt>
        </EarnCard>
      ) : (
        <EarnCard coin={<Coin of={source} size={64} />} label="Best rate right now">
          <Txt size={size} weight="medium" track={-0.05}>No {source.code} pool holds over $1M</Txt>
        </EarnCard>
      )}
      {others.length > 0 && (
        <>
          <Txt size={20} weight="medium" track={-0.03} style={styles.subhead} accessibilityRole="header">Other ways to earn on {source.code}</Txt>
          <View style={styles.ways}>{others.map((way) => <WayCard key={way.id} way={way} source={source} amount={amount} />)}</View>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  bone: { width: "90%", maxWidth: 190, height: 34, marginTop: 4 },
  subhead: { marginTop: 28, marginBottom: 14 },
  ways: { flexDirection: "row", flexWrap: "wrap", gap: 12 }
});
