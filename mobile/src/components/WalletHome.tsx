import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { CopyButton } from "@/components/CopyButton";
import { Cta } from "@/components/Cta";
import { KeyText } from "@/components/KeyText";
import { SmallButton } from "@/components/SmallButton";
import { Txt } from "@/components/Txt";
import { hasDeviceLock } from "@/lib/deviceLock";
import { useSession } from "@/session";
import { color, radius } from "@/theme";

function MainnetActions() {
  const { privy, showWallet } = useSession();
  const [locked, setLocked] = useState(true);

  useEffect(() => {
    hasDeviceLock().then(setLocked, () => undefined);
  }, []);

  return (
    <>
      {!locked && <Txt size={15} weight="medium" tone={color.bad}>Set a screen lock to protect this wallet</Txt>}
      <Cta label="Receive" onPress={() => showWallet("receive")} />
      {privy.problem ? <Txt size={15} tone={color.bad} accessibilityRole="alert">{privy.problem}</Txt> : null}
      <View style={styles.row}>
        <SmallButton label={privy.busy ? "Signing out…" : "Sign out"} onPress={privy.logout} />
      </View>
    </>
  );
}

export function WalletHome({ address }: { address: string }) {
  const { testnet } = useSession();
  return (
    <>
      <View style={styles.address}>
        <KeyText text={address} />
        <CopyButton label="Copy" text={address} />
      </View>
      {!testnet && <MainnetActions />}
    </>
  );
}

const styles = StyleSheet.create({
  address: { gap: 12, padding: 18, borderRadius: radius.tile, backgroundColor: color.tint },
  row: { flexDirection: "row", justifyContent: "center" }
});
