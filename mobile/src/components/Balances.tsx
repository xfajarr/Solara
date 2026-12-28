import { StyleSheet, View } from "react-native";
import { capitalized, formatDollars, formatTokens, locale } from "~/lib/format";
import { marketId } from "~/lib/markets";
import type { Account, BalanceLine } from "~/lib/stellar/types";
import { Coin, UnknownCoin } from "@/components/Coin";
import { FaucetButton } from "@/components/FaucetButton";
import { Problem } from "@/components/Problem";
import { Txt } from "@/components/Txt";
import { SOURCE_NAMES } from "@/lib/sources";
import { useSession } from "@/session";
import { color, radius, shadow } from "@/theme";

const amountText = (amount: number) => (amount < 1 ? formatTokens(amount, null, locale()).text : new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(amount));

function Balance({ line }: { line: BalanceLine }) {
  const { catalog, markets, testnet } = useSession();
  const ref = { code: line.asset_code ?? "XLM", issuer: line.asset_issuer ?? null };
  const isRef = (item: { code: string; issuer: string | null }) => item.code === ref.code && item.issuer === ref.issuer;
  const asset = catalog.assets.find(isRef);
  const source = catalog.sources.find(isRef);
  const listed = source ?? asset;
  const amount = Number(line.balance);
  const price = testnet ? null : markets.data?.get(marketId(ref))?.price;
  return (
    <View style={styles.row}>
      {listed ? <Coin of={listed} size={40} /> : <UnknownCoin code={ref.code} size={40} />}
      <View style={styles.names}>
        <Txt weight="medium" numberOfLines={1}>{asset ? capitalized(asset.want) : source ? SOURCE_NAMES[ref.code] : ref.code}</Txt>
        <Txt size={13} tone={color.muted}>{ref.code}</Txt>
      </View>
      <View style={styles.figures}>
        <Txt weight="semibold">{amountText(amount)}</Txt>
        {price != null && <Txt size={13} tone={color.muted}>{formatDollars(amount * price, locale())}</Txt>}
      </View>
    </View>
  );
}

export function Balances({ account }: { account: Account }) {
  const { testnet, markets, wallet } = useSession();
  return (
    <View style={styles.stack}>
      {wallet.account.status === "error" && <Problem text="Couldn't load your balances." onRetry={wallet.account.reload} />}
      {!testnet && markets.status === "error" && <Problem text="Couldn't load prices." onRetry={markets.reload} />}
      <View style={styles.list}>
        {account.balances
          .filter((line) => line.asset_type === "native" || (line.asset_code && Number(line.balance) > 0))
          .map((line) => <Balance key={(line.asset_code ?? "XLM") + (line.asset_issuer ?? "")} line={line} />)}
      </View>
      {testnet && <FaucetButton />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  list: { padding: 6, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 62, paddingVertical: 8, paddingHorizontal: 12 },
  names: { flex: 1, gap: 2 },
  figures: { alignItems: "flex-end", gap: 1 }
});
