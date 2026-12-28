import { StyleSheet, View } from "react-native";
import { Balances } from "@/components/Balances";
import { PlayWalletButton } from "@/components/PlayWalletButton";
import { TabScreen } from "@/components/TabScreen";
import { Title } from "@/components/Title";
import { useSession } from "@/session";

export default function Holdings() {
  const { mode, wallet } = useSession();
  return (
    <TabScreen>
      <Title>{mode === "pro" ? "Portfolio" : "Holdings"}</Title>
      <View style={styles.body}>{wallet.address ? <Balances /> : <PlayWalletButton />}</View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 20 }
});
