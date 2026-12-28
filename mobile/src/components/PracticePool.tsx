import { StyleSheet, View, useWindowDimensions } from "react-native";
import { TEST_VENUE } from "~/lib/stellar/venues";
import { Cta } from "@/components/Cta";
import { DepositList } from "@/components/DepositList";
import { CoinCard } from "@/components/CoinCard";
import { EarnSheet } from "@/components/EarnSheet";
import { PlaceCoin } from "@/components/PlaceCoin";
import { Txt } from "@/components/Txt";
import { WalletGate } from "@/components/WalletGate";
import { useEarnDesk } from "@/hooks/useEarnDesk";
import { useSession } from "@/session";
import { color, fluid } from "@/theme";

const VENUES = [TEST_VENUE];

export function PracticePool() {
  const { held, amount } = useSession();
  const { width } = useWindowDimensions();
  const { deposits, earn, deposit, withdraw } = useEarnDesk(VENUES);

  return (
    <View style={styles.stack}>
      <CoinCard
        coin={<PlaceCoin place={TEST_VENUE.place} source={held} size={64} />}
        label="Practice pool"
        action={<WalletGate>{() => <Cta label={"Deposit " + (amount ?? "") + " " + held.code} disabled={!amount} onPress={() => deposit(TEST_VENUE)} />}</WalletGate>}
      >
        <Txt size={fluid(width, 0.066, 24, 30)} weight="medium" track={-0.05}>Deposit test {held.code} on {TEST_VENUE.place}</Txt>
        {!amount && <Txt size={15} tone={color.bad}>Type an amount above zero.</Txt>}
      </CoinCard>
      <DepositList deposits={deposits} source={held} onWithdraw={withdraw} />
      <EarnSheet earn={earn} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 }
});
