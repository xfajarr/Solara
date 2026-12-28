import { StyleSheet, View } from "react-native";
import { capitalized, formatTokens, locale } from "~/lib/format";
import type { BalanceLine, Catalog } from "~/lib/stellar/types";
import { Bone } from "@/components/Bone";
import { Coin } from "@/components/Coin";
import { FaucetButton } from "@/components/FaucetButton";
import { Problem } from "@/components/Problem";
import { Txt } from "@/components/Txt";
import { SOURCE_NAMES } from "@/lib/sources";
import { useSession } from "@/session";
import { color, radius, shadow } from "@/theme";

const amountText = (amount: number) => (amount < 1 ? formatTokens(amount, null, locale()).text : new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(amount));

function Balance({ line, catalog }: { line: BalanceLine; catalog: Catalog }) {
  const code = line.asset_code ?? "XLM";
  const issuer = line.asset_issuer ?? null;
  const source = catalog.sources.find((item) => item.code === code && item.issuer === issuer);
  const asset = catalog.assets.find((item) => item.code === code && item.issuer === issuer);
  const listed = source ?? asset;
  if (!listed) return null;
  return (
    <View style={styles.row}>
      <Coin of={listed} size={40} />
      <View style={styles.names}>
        <Txt weight="medium" numberOfLines={1}>{asset ? capitalized(asset.want) : SOURCE_NAMES[code]}</Txt>
        <Txt size={13} tone={color.muted}>{code}</Txt>
      </View>
      <Txt weight="semibold">{amountText(Number(line.balance))}</Txt>
    </View>
  );
}

export function Balances() {
  const { catalog, wallet } = useSession();
  const { data, status, reload } = wallet.account;
  return (
    <View style={styles.stack}>
      {status === "error" && <Problem text="Couldn't load your balances." onRetry={reload} />}
      {status === "loading" && data === undefined && <Bone style={styles.bone} />}
      {data && (
        <View style={styles.list}>
          {data.balances
            .filter((line) => line.asset_type === "native" || Number(line.balance) > 0)
            .map((line) => <Balance key={(line.asset_code ?? "XLM") + (line.asset_issuer ?? "")} line={line} catalog={catalog} />)}
        </View>
      )}
      <FaucetButton />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  bone: { height: 72, borderRadius: radius.card },
  list: { padding: 6, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 62, paddingVertical: 8, paddingHorizontal: 12 },
  names: { flex: 1, gap: 2 }
});
