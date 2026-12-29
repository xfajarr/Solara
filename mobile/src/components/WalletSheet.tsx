import { StyleSheet, View } from "react-native";
import { AddUsdcSheet } from "@/components/AddUsdcSheet";
import { NetworkSwitch } from "@/components/NetworkSwitch";
import { ReceiveAddress } from "@/components/ReceiveAddress";
import { Sheet } from "@/components/Sheet";
import { WalletGate } from "@/components/WalletGate";
import { WalletHome } from "@/components/WalletHome";
import { useAddUsdc } from "@/hooks/useAddUsdc";
import { useSession } from "@/session";

export function WalletSheet() {
  const { testnet, privy, wallet, walletView, showWallet } = useSession();
  const adding = useAddUsdc();
  const { address } = wallet;
  const locked = !testnet && privy.busy;
  const close = () => showWallet(null);

  if (adding.stage) return <AddUsdcSheet adding={adding} />;
  if (!walletView) return null;
  if (walletView === "receive" && address) {
    return <Sheet title="Receive" locked={locked} onClose={close}><ReceiveAddress address={address} onAddUsdc={() => adding.open("usdc")} /></Sheet>;
  }
  return (
    <Sheet title="Your wallet" locked={locked} onClose={close}>
      <View style={styles.body}>
        <NetworkSwitch />
        {address ? <WalletHome address={address} /> : <WalletGate>{() => null}</WalletGate>}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, paddingHorizontal: 8, paddingBottom: 8 }
});
