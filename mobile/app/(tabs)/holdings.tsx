import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Balances } from "@/components/Balances";
import { TabScreen } from "@/components/TabScreen";
import { Title } from "@/components/Title";
import { WalletGate } from "@/components/WalletGate";
import { useSession } from "@/session";

export default function Holdings() {
  const { mode, wallet, markets } = useSession();
  const [pulled, setPulled] = useState(false);
  const refresh = () => {
    setPulled(true);
    wallet.account.reload();
    markets.reload();
  };
  return (
    <TabScreen refreshing={pulled && wallet.account.status === "loading"} onRefresh={refresh}>
      <Title>{mode === "pro" ? "Portfolio" : "Holdings"}</Title>
      <View style={styles.body}><WalletGate>{(account) => <Balances account={account} />}</WalletGate></View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 20 }
});
