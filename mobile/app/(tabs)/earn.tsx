import { StyleSheet, View, useWindowDimensions } from "react-native";
import { AmountLine } from "@/components/AmountLine";
import { BestRate } from "@/components/BestRate";
import { PracticePool } from "@/components/PracticePool";
import { TabScreen } from "@/components/TabScreen";
import { useSession } from "@/session";
import { fluid } from "@/theme";

export default function Earn() {
  const { testnet, catalog, held, pickHeld } = useSession();
  const { width } = useWindowDimensions();
  return (
    <TabScreen>
      <View style={styles.ask}><AmountLine word="I hold" sheetTitle="I hold" size={fluid(width, 0.076, 26, 40)} source={held} sources={catalog.sources} onPick={pickHeld} /></View>
      {testnet ? <PracticePool /> : <BestRate />}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  ask: { marginBottom: 24 }
});
