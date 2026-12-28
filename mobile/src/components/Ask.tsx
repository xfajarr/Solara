import { useState } from "react";
import { StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { AssetSheet } from "@/components/AssetSheet";
import { Chip } from "@/components/Chip";
import { Choice } from "@/components/Choice";
import { SourceSheet } from "@/components/SourceSheet";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color, fluid, font, shadow } from "@/theme";

const QUICK_AMOUNTS = ["10", "50", "100", "500"];
const LONGEST_AMOUNT = 18;

const amountWidth = (text: string, size: number) => {
  const ems = [...(text || "0")].reduce((sum, mark) => sum + (/\d/.test(mark) ? 0.6 : 0.26), 0);
  return Math.max(1.6, ems + 0.9) * size;
};

export function Ask({ fixed }: { fixed: boolean }) {
  const { selected, source, amountText, setAmountText } = useSession();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<"asset" | "source" | null>(null);
  const size = fixed ? fluid(width, 0.062, 22, 30) : fluid(width, 0.076, 26, 40);
  const word = (text: string) => <Txt size={size} weight="medium" track={-0.05} tone={color.soft}>{text}</Txt>;
  const close = () => setOpen(null);

  return (
    <View style={styles.ask}>
      {!fixed && (
        <View style={styles.line}>
          {word("I want")}
          <Choice hero of={selected} text={selected.want} label={"I want " + selected.want + ". Change"} size={size} onPress={() => setOpen("asset")} />
        </View>
      )}
      <View style={styles.line}>
        {word(fixed ? "Buy with" : "with")}
        <TextInput
          accessibilityLabel="Amount" keyboardType="decimal-pad" maxLength={LONGEST_AMOUNT} selectTextOnFocus selectionColor={color.accent} allowFontScaling={false}
          value={amountText} onChangeText={(text) => setAmountText(text, true)}
          style={[styles.amount, { width: amountWidth(amountText, size), height: size * 1.5, borderRadius: size * 0.42, fontSize: size, letterSpacing: size * -0.05 }]}
        />
        <Choice of={source} text={source.label} label={"Pay with " + source.label + ". Change"} size={size} onPress={() => setOpen("source")} />
      </View>
      <View style={styles.chips}>
        {QUICK_AMOUNTS.map((value) => <Chip key={value} label={(source.dollar ? "$" : "") + value} on={amountText === value} onPress={() => setAmountText(value)} />)}
      </View>
      {open === "asset" && <AssetSheet onClose={close} />}
      {open === "source" && <SourceSheet onClose={close} />}
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { gap: 10, marginBottom: 24 },
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 8 },
  amount: { maxWidth: "100%", paddingVertical: 0, paddingHorizontal: 0, textAlign: "center", color: color.ink, fontFamily: font.medium, includeFontPadding: false, backgroundColor: color.surface, boxShadow: shadow.card },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }
});
