import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { Choice } from "@/components/Choice";
import { SourceSheet } from "@/components/SourceSheet";
import { Word } from "@/components/Word";
import type { Source } from "~/lib/stellar/types";
import { useSession } from "@/session";
import { color, font, shadow } from "@/theme";

const LONGEST_AMOUNT = 18;

const amountWidth = (text: string, size: number) => {
  const ems = [...(text || "0")].reduce((sum, mark) => sum + (/\d/.test(mark) ? 0.6 : 0.26), 0);
  return Math.max(1.6, ems + 0.9) * size;
};

type AmountLineProps = { word: string; sheetTitle: string; size: number; source: Source; sources: Source[]; onPick: (id: string) => void };

export function AmountLine({ word, sheetTitle, size, source, sources, onPick }: AmountLineProps) {
  const { amountText, setAmountText } = useSession();
  const [picking, setPicking] = useState(false);
  return (
    <View style={styles.line}>
      <Word size={size}>{word}</Word>
      <TextInput
        accessibilityLabel="Amount" keyboardType="decimal-pad" maxLength={LONGEST_AMOUNT} selectTextOnFocus selectionColor={color.accent} allowFontScaling={false}
        value={amountText} onChangeText={(text) => setAmountText(text, true)}
        style={[styles.amount, { width: amountWidth(amountText, size), height: size * 1.5, borderRadius: size * 0.42, fontSize: size, letterSpacing: size * -0.05 }]}
      />
      <Choice of={source} text={source.label} label={sheetTitle + " " + source.label + ". Change"} size={size} onPress={() => setPicking(true)} />
      {picking && <SourceSheet title={sheetTitle} selected={source} sources={sources} onPick={onPick} onClose={() => setPicking(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 8 },
  amount: { maxWidth: "100%", paddingVertical: 0, paddingHorizontal: 0, textAlign: "center", color: color.ink, fontFamily: font.medium, includeFontPadding: false, backgroundColor: color.surface, boxShadow: shadow.card }
});
