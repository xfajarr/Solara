import { StyleSheet, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { CopyButton } from "@/components/CopyButton";
import { KeyText } from "@/components/KeyText";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color } from "@/theme";

const QR_SIZE = 220;

export function ReceiveAddress({ address }: { address: string }) {
  const { device } = useSession();
  return (
    <View style={styles.body}>
      <View accessibilityRole="image" accessibilityLabel="Address as a QR code" style={styles.code}>
        <QRCode value={address} size={QR_SIZE} color={color.ink} backgroundColor={color.surface} />
      </View>
      <KeyText text={address} centred />
      <View><CopyButton label="Copy address" text={address} /></View>
      {device.account.data === null && <Txt size={15} weight="medium" style={styles.note}>Send XLM to start. Stellar needs 1 XLM to open an account.</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 16, paddingHorizontal: 8, paddingBottom: 8 },
  code: { padding: 12 },
  note: { textAlign: "center" }
});
