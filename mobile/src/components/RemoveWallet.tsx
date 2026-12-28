import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Cta } from "@/components/Cta";
import { TextButton } from "@/components/TextButton";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color } from "@/theme";

export function RemoveWallet() {
  const { device } = useSession();
  const [sure, setSure] = useState(false);
  return (
    <View style={styles.body}>
      <Txt weight="medium">{sure ? "Remove it now? This cannot be undone." : "Without your saved key you cannot get this wallet back."}</Txt>
      {device.problem ? <Txt size={15} tone={color.bad} accessibilityRole="alert">{device.problem}</Txt> : null}
      {sure
        ? <Cta label={device.busy ? "Removing…" : "Yes, remove it"} busy={device.busy} onPress={device.remove} />
        : <Cta label="Remove from this phone" onPress={() => setSure(true)} />}
      {!device.busy && <TextButton label="Keep it" onPress={() => device.show("home")} />}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14, paddingHorizontal: 8, paddingBottom: 8 }
});
