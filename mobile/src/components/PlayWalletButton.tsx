import { View } from "react-native";
import { Cta } from "@/components/Cta";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color } from "@/theme";

export function PlayWalletButton({ small = false }: { small?: boolean }) {
  const { wallet } = useSession();
  const busy = wallet.starting === "busy";
  return (
    <View style={{ gap: 8, alignSelf: "stretch" }}>
      {wallet.starting === "failed" && <Txt size={small ? 13 : 15} tone={color.bad} accessibilityRole="alert">The testnet faucet did not respond.</Txt>}
      <Cta small={small} busy={busy} label={busy ? "Getting play money…" : "Try with play money"} onPress={wallet.start} />
    </View>
  );
}
