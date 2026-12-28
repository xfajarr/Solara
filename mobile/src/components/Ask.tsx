import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import type { NetworkId, Source } from "~/lib/stellar/types";
import { AmountLine } from "@/components/AmountLine";
import { AssetSheet } from "@/components/AssetSheet";
import { Chip } from "@/components/Chip";
import { Choice } from "@/components/Choice";
import { Word } from "@/components/Word";
import { useSession } from "@/session";
import { fluid } from "@/theme";

const PAYS_WITH = ["USDC", "XLM"];
const paysOnPhone = ({ code }: Source) => PAYS_WITH.includes(code);

const QUICK_AMOUNTS: Record<NetworkId, string[]> = { public: ["10", "50", "100", "500"], testnet: ["10", "25", "50", "100"] };

export function Ask({ fixed }: { fixed: boolean }) {
  const { network, catalog, selected, source, pickSource, amountText, setAmountText } = useSession();
  const { width } = useWindowDimensions();
  const [picking, setPicking] = useState(false);
  const size = fixed ? fluid(width, 0.062, 22, 30) : fluid(width, 0.076, 26, 40);

  return (
    <View style={styles.ask}>
      {!fixed && (
        <View style={styles.line}>
          <Word size={size}>I want</Word>
          <Choice hero of={selected} text={selected.want} label={"I want " + selected.want + ". Change"} size={size} onPress={() => setPicking(true)} />
        </View>
      )}
      <AmountLine word={fixed ? "Buy with" : "with"} sheetTitle="Pay with" size={size} source={source} sources={catalog.sources.filter(paysOnPhone)} onPick={pickSource} />
      <View style={styles.chips}>
        {QUICK_AMOUNTS[network.id].map((value) => <Chip key={value} label={(source.dollar ? "$" : "") + value} on={amountText === value} onPress={() => setAmountText(value)} />)}
      </View>
      {picking && <AssetSheet onClose={() => setPicking(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { gap: 10, marginBottom: 24 },
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }
});
