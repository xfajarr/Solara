import { View } from "react-native";
import { Cta } from "@/components/Cta";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color } from "@/theme";

export function PlayWalletButton() {
  const { play } = useSession();
  const busy = play.starting === "busy";
  return (
    <View style={{ gap: 8, alignSelf: "stretch" }}>
      {play.starting === "failed" && <Txt size={15} tone={color.bad} accessibilityRole="alert">The testnet faucet did not respond.</Txt>}
      <Cta busy={busy} label={busy ? "Getting play money…" : "Try with play money"} onPress={play.start} />
    </View>
  );
}
