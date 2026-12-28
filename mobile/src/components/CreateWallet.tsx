import { StyleSheet, View } from "react-native";
import { Cta } from "@/components/Cta";
import { TextButton } from "@/components/TextButton";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color } from "@/theme";

export function CreateWallet() {
  const { device, play } = useSession();
  return (
    <View style={styles.stack}>
      {device.problem && !device.view ? <Txt size={15} tone={color.bad} accessibilityRole="alert">{device.problem}</Txt> : null}
      <Cta label={device.busy ? "Creating…" : "Create wallet"} busy={device.busy} onPress={device.create} />
      <View style={styles.others}>
        <TextButton label="I have a key" onPress={() => device.show("restore")} />
        <TextButton label="Try with play money" onPress={play.start} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 6 },
  others: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 14 }
});
