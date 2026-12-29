import { StyleSheet, View } from "react-native";
import type { NetworkId } from "~/lib/stellar/types";
import { PillSwitch } from "@/components/PillSwitch";
import { useSession } from "@/session";
import { color } from "@/theme";

const NETWORK_NAMES: { id: NetworkId; label: string }[] = [{ id: "public", label: "Mainnet" }, { id: "testnet", label: "Testnet" }];

export function NetworkSwitch() {
  const { network, switchNetwork } = useSession();
  return <View style={styles.row}><PillSwitch options={NETWORK_NAMES} value={network.id} itemWidth={86} track={color.tint} onPick={switchNetwork} /></View>;
}

const styles = StyleSheet.create({
  row: { alignItems: "center" }
});
