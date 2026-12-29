import { StyleSheet, View } from "react-native";
import { Mark } from "@/components/Mark";
import { PillSwitch } from "@/components/PillSwitch";
import { WalletChip } from "@/components/WalletChip";
import { useSession } from "@/session";
import type { Mode } from "@/session";

const MODES: { id: Mode; label: string }[] = [{ id: "lite", label: "Easy" }, { id: "pro", label: "Pro" }];

export function Header() {
  const { mode, setMode } = useSession();
  return (
    <View style={styles.header}>
      <Mark size={36} />
      <View style={styles.side}>
        <WalletChip />
        <PillSwitch options={MODES} value={mode} itemWidth={62} onPick={setMode} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44, marginBottom: 28 },
  side: { flexDirection: "row", alignItems: "center", gap: 8 }
});
