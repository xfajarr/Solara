import { Pressable, StyleSheet } from "react-native";
import { shortAddress } from "~/lib/format";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color, radius, shadow } from "@/theme";

export function WalletChip() {
  const { testnet, privy } = useSession();
  if (testnet || !privy.address) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={"Wallet " + shortAddress(privy.address)} hitSlop={4} onPress={() => privy.show("home")} style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
      <Txt size={13} weight="medium">{shortAddress(privy.address)}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: radius.full, backgroundColor: color.surface, boxShadow: shadow.pill },
  pressed: { opacity: 0.7 }
});
