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

export function WalletHome({ address }: { address: string }) {
  const { device } = useSession();
  const [locked, setLocked] = useState(true);

  useEffect(() => {
    hasDeviceLock().then(setLocked, () => undefined);
  }, []);

  return (
    <View style={styles.body}>
      <View style={styles.address}>
        <KeyText text={address} />
        {device.status === "ready" && <CopyButton label="Copy" text={address} />}
      </View>
      {!locked && <Txt size={15} weight="medium" tone={color.bad}>Set a screen lock to protect this wallet</Txt>}
      {device.status === "ready" ? <Cta label="Receive" onPress={() => device.show("receive")} /> : <Cta label="Save your key" onPress={() => device.show("backup")} />}
      <View style={styles.row}>
        <SmallButton label="Back up key" onPress={() => device.show("backup")} />
        <SmallButton label="Remove" onPress={() => device.show("remove")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, paddingHorizontal: 8, paddingBottom: 8 },
  address: { gap: 12, padding: 18, borderRadius: radius.tile, backgroundColor: color.tint },
  row: { flexDirection: "row", justifyContent: "center", gap: 10 }
});
