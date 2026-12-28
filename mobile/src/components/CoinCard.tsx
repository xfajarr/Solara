import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Txt } from "@/components/Txt";
import { color, radius, shadow } from "@/theme";

export function CoinCard({ coin, label, action, children }: { coin: ReactNode; label: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        {coin}
        <View style={styles.main} accessibilityLiveRegion="polite">
          <Txt size={15} weight="medium" tone={color.muted}>{label}</Txt>
          {children}
        </View>
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 18, padding: 22, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  head: { flexDirection: "row", alignItems: "center", gap: 20 },
  main: { flex: 1, gap: 3 }
});
