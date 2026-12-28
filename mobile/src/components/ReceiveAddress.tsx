import { ScrollView, StyleSheet, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { CopyButton } from "@/components/CopyButton";
import { Cta } from "@/components/Cta";
import { KeyText } from "@/components/KeyText";
import { Txt } from "@/components/Txt";
import { canAddUsdc, holdsUsdc } from "@/hooks/useAddUsdc";
import { useSession } from "@/session";
import { color } from "@/theme";

const QR_SIZE = 220;

export function ReceiveAddress({ address, onAddUsdc }: { address: string; onAddUsdc: () => void }) {
  const { device } = useSession();
  const account = device.status === "ready" ? device.account.data : undefined;
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
      <View accessibilityRole="image" accessibilityLabel="Address as a QR code" style={styles.code}>
        <QRCode value={address} size={QR_SIZE} color={color.ink} backgroundColor={color.surface} />
      </View>
      <KeyText text={address} centred />
      <View><CopyButton label="Copy address" text={address} /></View>
      {device.account.data === null && <Txt size={15} weight="medium" style={styles.note}>Send XLM to start. Stellar needs 1 XLM to open an account.</Txt>}
      {account && !holdsUsdc(account) && (
        <View style={styles.usdc}>
          <Txt size={15} weight="medium" style={styles.note}>Stellar sets aside 0.5 XLM to hold USDC.</Txt>
          <Cta label="Add USDC" disabled={!canAddUsdc(account)} onPress={onAddUsdc} />
          {!canAddUsdc(account) && <Txt size={14} tone={color.bad} style={styles.note}>Send a little more XLM first.</Txt>}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  body: { alignItems: "center", gap: 16, paddingHorizontal: 8, paddingBottom: 8 },
  code: { padding: 12 },
  usdc: { alignSelf: "stretch", gap: 10 },
  note: { textAlign: "center" }
});
