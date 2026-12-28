import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ImpactLine } from "@/components/ImpactLine";
import { Cta } from "@/components/Cta";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/Icon";
import { Sheet } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import type { Stage } from "@/hooks/useTransaction";
import { useSession } from "@/session";
import { color, radius } from "@/theme";

export type Term = { icon: IconName; text: string };
export type Side = { label: string; value: string };
export type Check = { title: string; from: Side; to: Side; guard: Term; impact?: number | null; details: Term[]; sending: string };
export type Finished = { title: string; text: string };

type ConfirmSheetProps<Job> = {
  stage: Stage<Job>;
  check: (job: Job) => Check;
  finished: (job: Job, received: string | null) => Finished;
  onConfirm: () => void;
  onClose: () => void;
};

const TermLine = ({ icon, text }: Term) => (
  <View style={styles.term}>
    <Icon name={icon} size={22} />
    <Txt size={15} style={styles.termText}>{text}</Txt>
  </View>
);

const SideLine = ({ label, value }: Side) => (
  <View>
    <Txt size={14} tone={color.muted}>{label}</Txt>
    <Txt size={26} weight="medium" track={-0.04}>{value}</Txt>
  </View>
);

function Details({ terms }: { terms: Term[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.details}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} hitSlop={8} onPress={() => setOpen(!open)} style={styles.summary}>
        <Txt size={15} weight="medium">Details</Txt>
        <View style={open && styles.flipped}><Icon name="down" size={16} /></View>
      </Pressable>
      {open && terms.map((term) => <TermLine key={term.text} {...term} />)}
    </View>
  );
}

function Done({ title, text, hash, onClose }: Finished & { hash: string; onClose: () => void }) {
  const { network } = useSession();
  return (
    <View style={styles.done}>
      <Icon name="verified" size={84} tint={color.good} />
      <Txt size={26} weight="semibold" track={-0.04} style={styles.centred} accessibilityRole="header">{title}</Txt>
      <Txt size={17} style={styles.centred}>{text}</Txt>
      <Cta label="Done" onPress={onClose} />
      <Pressable accessibilityRole="link" hitSlop={8} onPress={() => Linking.openURL(network.explorer + "/tx/" + hash)} style={styles.receipt}>
        <Txt size={15} weight="medium" style={styles.underlined}>See the receipt on Stellar Expert</Txt>
      </Pressable>
    </View>
  );
}

export function ConfirmSheet<Job>({ stage, check, finished, onConfirm, onClose }: ConfirmSheetProps<Job>) {
  const { testnet } = useSession();
  if (stage.step === "done") {
    return <Sheet title="" onClose={onClose}><Done {...finished(stage.job, stage.received)} hash={stage.hash} onClose={onClose} /></Sheet>;
  }
  if (stage.step === "error") {
    return (
      <Sheet title="Not completed" onClose={onClose}>
        <View style={styles.body}>
          <Txt tone={color.bad} accessibilityRole="alert">{stage.message}</Txt>
          <Cta label="Back" onPress={onClose} />
        </View>
      </Sheet>
    );
  }
  const shown = check(stage.job);
  const label = stage.step === "review" ? testnet ? "Confirm with play money" : "Confirm" : stage.step === "signing" ? "Signing…" : shown.sending;
  return (
    <Sheet title={shown.title} locked={stage.step === "sending"} onClose={onClose}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        {stage.notice && <Txt size={15} tone={color.bad} accessibilityRole="alert">{stage.notice}</Txt>}
        <View style={styles.order}>
          <SideLine {...shown.from} />
          <Icon name="arrowDown" size={18} tint={color.muted} />
          <SideLine {...shown.to} />
        </View>
        <TermLine {...shown.guard} />
        <ImpactLine impact={shown.impact ?? null} />
        <Details terms={shown.details} />
        <Cta label={label} busy={stage.step !== "review"} onPress={onConfirm} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  body: { gap: 16, paddingHorizontal: 8, paddingBottom: 8 },
  order: { gap: 10, padding: 18, borderRadius: radius.tile, backgroundColor: color.tint },
  term: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  termText: { flex: 1 },
  details: { gap: 14 },
  summary: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, minHeight: 32 },
  flipped: { transform: [{ rotate: "180deg" }] },
  done: { alignItems: "center", gap: 12, paddingHorizontal: 8, paddingBottom: 8 },
  centred: { textAlign: "center" },
  receipt: { minHeight: 44, justifyContent: "center" },
  underlined: { textDecorationLine: "underline" }
});
