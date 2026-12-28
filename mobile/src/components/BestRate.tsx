import { router } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { formatEarned, formatPercent, formatUsd, locale } from "~/lib/format";
import { venuesFor } from "~/lib/stellar/venues";
import { Bone } from "@/components/Bone";
import { Coin } from "@/components/Coin";
import { Cta } from "@/components/Cta";
import { CoinCard } from "@/components/CoinCard";
import { PlaceCoin } from "@/components/PlaceCoin";
import { DepositList } from "@/components/DepositList";
import { EarnSheet } from "@/components/EarnSheet";
import { Txt } from "@/components/Txt";
import { WalletGate } from "@/components/WalletGate";
import { WayCard } from "@/components/WayCard";
import { Problem } from "@/components/Problem";
import { useEarnDesk } from "@/hooks/useEarnDesk";
import { useRemote } from "@/hooks/useRemote";
import { assetPath } from "@/lib/paths";
import { loadPools, waysToEarn } from "@/lib/pools";
import { useSession } from "@/session";
import { color, fluid } from "@/theme";

const RATES_MS = 50000;

export function BestRate() {
  const { catalog, held, amount, wallet } = useSession();
  const { width } = useWindowDimensions();
  const pools = useRemote("pools", loadPools, { timeoutMs: RATES_MS });
  const venues = useMemo(() => venuesFor(held.code), [held.code]);
  const { deposits, earn, deposit, withdraw } = useEarnDesk(venues);
  const size = fluid(width, 0.066, 24, 30);

  if (!pools.data) {
    if (pools.status === "error") return <Problem text="Couldn't load the rates." onRetry={pools.reload} />;
    return <CoinCard coin={<Coin of={held} size={64} />} label="Looking for the best rate"><Bone style={styles.bone} /></CoinCard>;
  }

  const { best, others } = waysToEarn(pools.data, held.code, catalog.assets);
  const bestAsset = best?.asset;
  const bestVenue = best?.venue;
  const line = best && [formatPercent(best.rate, locale()) + (best.venue?.kind === "vault" ? " target" : ""), best.place, formatUsd(best.size, locale()) + " inside", ...(best.rewards ? ["partly reward tokens"] : [])].join(" · ");
  return (
    <View style={styles.stack}>
      {best ? (
        <CoinCard
          coin={bestAsset ? <Coin of={bestAsset} size={64} /> : <PlaceCoin place={best.place} source={held} size={64} />}
          label={amount ? "You could earn about" : "Best rate right now"}
          action={bestAsset ? <Cta label={"Buy " + bestAsset.want} onPress={() => router.push(assetPath(bestAsset))} /> : bestVenue && <WalletGate>{() => <Cta label={"Deposit " + (amount ?? "") + " " + held.code} disabled={!amount} onPress={() => deposit(bestVenue)} />}</WalletGate>}
        >
          <Txt size={size} weight="medium" track={-0.05} tone={color.good}>{amount ? formatEarned(Number(amount) * best.rate / 100, held, locale()) : formatPercent(best.rate, locale())} a year</Txt>
          <Txt size={14} tone={color.muted}>{line}</Txt>
        </CoinCard>
      ) : (
        <CoinCard coin={<Coin of={held} size={64} />} label="Best rate right now">
          <Txt size={size} weight="medium" track={-0.05}>No {held.code} pool holds over $1M</Txt>
        </CoinCard>
      )}
      <DepositList deposits={deposits} source={held} onWithdraw={withdraw} />
      <EarnSheet earn={earn} />
      {others.length > 0 && (
        <>
          <Txt size={20} weight="medium" track={-0.03} style={styles.subhead} accessibilityRole="header">Other ways to earn on {held.code}</Txt>
          <View style={styles.ways}>{others.map((way) => <WayCard key={way.id} way={way} source={held} amount={amount} onDeposit={wallet.address && wallet.account.data ? deposit : null} />)}</View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bone: { width: "90%", maxWidth: 190, height: 34, marginTop: 4 },
  stack: { gap: 14 },
  subhead: { marginTop: 14 },
  ways: { flexDirection: "row", flexWrap: "wrap", gap: 12 }
});
