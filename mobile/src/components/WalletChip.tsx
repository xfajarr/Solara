import { Pressable, StyleSheet, View } from "react-native";
import { shortAddress } from "~/lib/format";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color, radius, shadow } from "@/theme";

export function WalletChip() {
  const { testnet, wallet, showWallet } = useSession();
  const networkName = testnet ? "Testnet" : "Mainnet";
  const address = wallet.address && shortAddress(wallet.address);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={["Wallet", address, networkName].filter(Boolean).join(" ")} hitSlop={4} onPress={() => showWallet("home")} style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
      {address && testnet && <View style={styles.dot} />}
      <Txt size={13} weight="medium" numberOfLines={1}>{address ?? networkName}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: radius.full, backgroundColor: color.surface, boxShadow: shadow.pill },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: color.accent },
  pressed: { opacity: 0.7 }
});
