import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Cta } from "@/components/Cta";
import { Field } from "@/components/Field";
import { TextButton } from "@/components/TextButton";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { color } from "@/theme";

const EMAIL = /^\S+@\S+\.\S+$/;

function EmailStep() {
  const { privy } = useSession();
  const [text, setText] = useState("");
  const email = text.trim();
  return (
    <>
      <Field label="Email" value={text} onChangeText={setText} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" editable={!privy.busy} />
      <Cta label="Continue" busy={privy.busy} disabled={!EMAIL.test(email)} onPress={() => privy.sendCode(email)} />
    </>
  );
}

function CodeStep() {
  const { privy } = useSession();
  const [code, setCode] = useState("");
  return (
    <>
      <Field label="Code from your email" value={code} onChangeText={(text) => setCode(text.replace(/\D/g, ""))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" editable={!privy.busy} />
      <Cta label="Sign in" busy={privy.busy} disabled={!code} onPress={() => privy.login(code)} />
      {!privy.busy && <TextButton label="Use another email" onPress={privy.changeEmail} />}
    </>
  );
}

export function SignIn() {
  const { privy } = useSession();
  return (
    <View style={styles.stack}>
      {privy.signedIn ? <Cta label={privy.busy ? "Opening your wallet…" : "Open wallet"} busy={privy.busy} onPress={privy.createWallet} /> : privy.sentTo ? <CodeStep /> : <EmailStep />}
      {privy.problem && !privy.view ? <Txt size={15} tone={color.bad} accessibilityRole="alert">{privy.problem}</Txt> : null}
      {privy.signedIn && !privy.busy && <TextButton label="Sign out" onPress={privy.logout} />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 }
});
