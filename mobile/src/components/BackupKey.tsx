import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CopyButton } from "@/components/CopyButton";
import { Cta } from "@/components/Cta";
import { Icon } from "@/components/Icon";
import { KeyText } from "@/components/KeyText";
import { Problem } from "@/components/Problem";
import { Bone } from "@/components/Bone";
import { Txt } from "@/components/Txt";
import { revealDeviceSecret } from "@/lib/deviceWallet";
import { SECRET_COPIED, copySecret } from "@/lib/secretClipboard";
import { useSession } from "@/session";
import { color, radius } from "@/theme";

export function BackupKey({ address }: { address: string }) {
  const { device } = useSession();
  const [secret, setSecret] = useState("");
  const [problem, setProblem] = useState("");
  const [ticked, setTicked] = useState(false);
  const open = useRef(true);
  const saved = device.status === "ready";

  const reveal = useCallback(() => {
    setProblem("");
    revealDeviceSecret(address).then(
      (found) => { if (open.current) setSecret(found); },
      (error: Error) => { if (open.current) setProblem(error.message + "."); }
    );
  }, [address]);

  useEffect(() => {
    open.current = true;
    reveal();
    return () => { open.current = false; };
  }, [reveal]);

  return (
    <View style={styles.body}>
      <Txt size={15} weight="medium">This key is the only way back if you lose this phone.</Txt>
      {problem ? <Problem text={problem} onRetry={reveal} /> : null}
      {!secret && !problem && <Bone style={styles.bone} />}
      {secret ? (
        <View style={styles.key}>
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden><KeyText text={secret} /></View>
          <CopyButton label="Copy" text={secret} copied={SECRET_COPIED} copy={copySecret} />
        </View>
      ) : null}
      {device.problem ? <Txt size={15} tone={color.bad} accessibilityRole="alert">{device.problem}</Txt> : null}
      {secret && !saved ? (
        <>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: ticked }} aria-checked={ticked} onPress={() => setTicked(!ticked)} style={styles.tick}>
            <View style={[styles.box, ticked && styles.boxOn]}>{ticked && <Icon name="check" size={16} tint={color.surface} />}</View>
            <Txt weight="medium">I saved this key</Txt>
          </Pressable>
          <Cta label="Continue" disabled={!ticked} busy={device.busy} onPress={device.markSaved} />
        </>
      ) : null}
      {secret && saved ? <Cta label="Done" onPress={() => device.show(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, paddingHorizontal: 8, paddingBottom: 8 },
  bone: { height: 110, borderRadius: radius.tile },
  key: { gap: 12, padding: 18, borderRadius: radius.tile, backgroundColor: color.tint },
  tick: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  box: { width: 26, height: 26, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 2, borderColor: color.ink },
  boxOn: { backgroundColor: color.ink }
});
