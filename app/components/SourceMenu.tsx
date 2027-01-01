import { useEffect, useState } from "react";
import { SourceCoin } from "~/components/Coin";
import { Menu } from "~/components/Menu";
import { formatTokens, locale } from "~/lib/format";
import { fromStroops } from "~/lib/stellar/amounts";
import type { Source } from "~/lib/stellar/types";
import { useSession } from "~/session";

const SOURCE_HINTS: Record<string, string> = { USDC: "Digital dollars", XLM: "Stellar lumens", EURC: "Digital euros" };

function useBalances(sources: Source[]): Record<string, string> {
  const { wallet } = useSession();
  const [balances, setBalances] = useState<Record<string, string>>({});
  const account = wallet.account;

  useEffect(() => {
    setBalances({});
    if (!account) return;
    let cancelled = false;
    import("~/lib/stellar/buy")
      .then((buy) => { if (!cancelled) setBalances(Object.fromEntries(sources.map((item) => [item.id, formatTokens(Number(fromStroops(buy.spendable(account, item))), null, locale()).text]))); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [account, sources]);

  return balances;
}

export function SourceMenu({ title, onClose }: { title: string; onClose: () => void }) {
  const { catalog, source, pickSource } = useSession();
  const balances = useBalances(catalog.sources);
  const items = catalog.sources.map((item) => ({ id: item.id, label: item.label, hint: SOURCE_HINTS[item.code], search: "", coin: <SourceCoin source={item} />, value: balances[item.id] }));
  return (
    <Menu
      title={title}
      searchable={false}
      selectedId={source.id}
      groups={[{ label: "", items }]}
      onPick={(id) => { pickSource(id); onClose(); }}
      onClose={onClose}
    />
  );
}
