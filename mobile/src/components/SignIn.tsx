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
  const [way, setWay] = useState<"google" | "email" | null>(null);
  const email = text.trim();
  const withGoogle = () => {
    setWay("google");
    privy.loginWithGoogle();
  };
  const withEmail = () => {
    setWay("email");
    privy.sendCode(email);
  };
  return (
    <>
      <Cta label="Continue with Google" icon="google" busy={privy.busy && way === "google"} disabled={privy.busy} onPress={withGoogle} />
      <Txt size={14} tone={color.muted} style={styles.or}>or</Txt>
      <Field label="Email" value={text} onChangeText={setText} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" editable={!privy.busy} />
      <Cta label="Continue" busy={privy.busy && way === "email"} disabled={privy.busy || !EMAIL.test(email)} onPress={withEmail} />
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
      {privy.problem ? <Txt size={15} tone={color.bad} accessibilityRole="alert">{privy.problem}</Txt> : null}
      {privy.signedIn && !privy.busy && <TextButton label="Sign out" onPress={privy.logout} />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  or: { textAlign: "center" }
});
