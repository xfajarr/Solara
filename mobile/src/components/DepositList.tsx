import { StyleSheet, View } from "react-native";
import { formatTokens, locale } from "~/lib/format";
import type { Source } from "~/lib/stellar/types";
import { Bone } from "@/components/Bone";
import { PlaceCoin } from "@/components/PlaceCoin";
import { Problem } from "@/components/Problem";
import { SmallButton } from "@/components/SmallButton";
import { Txt } from "@/components/Txt";
import type { Deposit, Deposits } from "@/hooks/useDeposits";
import type { Remote } from "@/hooks/useRemote";
import { color, radius, shadow } from "@/theme";

export function DepositList({ deposits, source, onWithdraw }: { deposits: Remote<Deposits>; source: Source; onWithdraw: (deposit: Deposit) => void }) {
  const { data, status, reload } = deposits;
  const found = data?.found ?? [];
  return (
    <>
      {(status === "error" || (status === "ready" && data?.missed)) && <Problem text="Couldn't load all your deposits." onRetry={reload} />}
      {status === "loading" && !data && <Bone style={styles.bone} />}
      {found.length > 0 && (
        <View style={styles.list}>
          <Txt size={13} weight="medium" tone={color.muted} style={styles.title}>Your deposits</Txt>
          {found.map((deposit) => (
            <View key={deposit.venue.contract} style={styles.row}>
              <PlaceCoin place={deposit.venue.place} source={source} size={40} />
              <View style={styles.names}>
                <Txt size={17} weight="semibold">{formatTokens(Number(deposit.amount), null, locale()).text} {source.code}</Txt>
                <Txt size={13} tone={color.muted} numberOfLines={1}>{deposit.venue.place}, {deposit.venue.name}</Txt>
              </View>
              <SmallButton label="Withdraw" strong onPress={() => onWithdraw(deposit)} />
            </View>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  bone: { height: 72, borderRadius: radius.card },
  list: { gap: 6, padding: 16, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  title: { marginLeft: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 18, minHeight: 58 },
  names: { flex: 1, gap: 1 }
});
