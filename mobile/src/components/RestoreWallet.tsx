import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { Cta } from "@/components/Cta";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color, font, radius } from "@/theme";

export function RestoreWallet() {
  const { device } = useSession();
  const [secret, setSecret] = useState("");
  return (
    <View style={styles.body}>
      <TextInput
        accessibilityLabel="Secret key" placeholder="Secret key" placeholderTextColor={color.muted} value={secret} onChangeText={setSecret}
        secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" importantForAutofill="no" textContentType="none" spellCheck={false} style={styles.field}
      />
      {device.problem ? <Txt size={15} tone={color.bad} accessibilityRole="alert">{device.problem}</Txt> : null}
      <Cta label={device.busy ? "Restoring…" : "Restore wallet"} busy={device.busy} disabled={!secret.trim()} onPress={() => device.restore(secret)} />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, paddingHorizontal: 8, paddingBottom: 8 },
  field: { minHeight: 56, paddingHorizontal: 18, borderRadius: radius.tile, backgroundColor: color.tint, color: color.ink, fontFamily: font.regular, fontSize: 16 }
});
