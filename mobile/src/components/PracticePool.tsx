import { StyleSheet, View, useWindowDimensions } from "react-native";
import { formatTokens, locale } from "~/lib/format";
import { fromStroops, trimAmount } from "~/lib/stellar/amounts";
import { TEST_VENUE } from "~/lib/stellar/venues";
import { Bone } from "@/components/Bone";
import { Cta } from "@/components/Cta";
import { EarnCard } from "@/components/EarnCard";
import { EarnSheet } from "@/components/EarnSheet";
import { PlaceCoin } from "@/components/PlaceCoin";
import { PlayWalletButton } from "@/components/PlayWalletButton";
import { Problem } from "@/components/Problem";
import { SmallButton } from "@/components/SmallButton";
import { Txt } from "@/components/Txt";
import { useDeposit, useEarn } from "@/hooks/useEarn";
import { useSession } from "@/session";
import { color, fluid, radius, shadow } from "@/theme";

export function PracticePool() {
  const { network, source, amount, wallet } = useSession();
  const { width } = useWindowDimensions();
  const deposit = useDeposit(network, wallet.address, source, TEST_VENUE);
  const earn = useEarn({
    network, address: wallet.address,
    onDone: () => {
      wallet.account.reload();
      deposit.reload();
    }
  });
  const position = deposit.data;
  const held = position ? trimAmount(fromStroops(position.assets)) : "";

  return (
    <View style={styles.stack}>
      <EarnCard
        coin={<PlaceCoin place={TEST_VENUE.place} source={source} size={64} />}
        label="Practice pool"
        action={wallet.address
          ? <Cta label={"Deposit " + (amount ?? "") + " " + source.code} disabled={!amount} onPress={() => amount && earn.open({ direction: "in", venue: TEST_VENUE, source, amount })} />
          : <PlayWalletButton />}
      >
        <Txt size={fluid(width, 0.066, 24, 30)} weight="medium" track={-0.05}>Deposit test {source.code} on {TEST_VENUE.place}</Txt>
        {!amount && <Txt size={15} tone={color.bad}>Type an amount above zero.</Txt>}
      </EarnCard>
      {deposit.status === "error" && <Problem text="Couldn't load your deposit." onRetry={deposit.reload} />}
      {deposit.status === "loading" && deposit.data === undefined && <Bone style={styles.bone} />}
      {position && (
        <View style={styles.row}>
          <PlaceCoin place={TEST_VENUE.place} source={source} size={40} />
          <View style={styles.names}>
            <Txt size={13} tone={color.muted}>Your deposit</Txt>
            <Txt size={17} weight="semibold">{formatTokens(Number(held), null, locale()).text} {source.code}</Txt>
          </View>
          <SmallButton label="Withdraw" strong onPress={() => earn.open({ direction: "out", venue: TEST_VENUE, source, amount: held, exit: position.exit })} />
        </View>
      )}
      <EarnSheet earn={earn} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  bone: { height: 72, borderRadius: radius.card },
  row: { flexDirection: "row", alignItems: "center", gap: 18, padding: 16, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  names: { flex: 1, gap: 1 }
});
