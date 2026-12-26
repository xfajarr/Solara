import { useEffect, useState } from "react";
import { SourceCoin } from "~/components/Coin";
import { Icon } from "~/components/Icon";
import { formatTokens, locale } from "~/lib/format";
import { fromStroops, trimAmount } from "~/lib/stellar/amounts";
import type { NetworkId } from "~/lib/stellar/types";
import { useSession } from "~/session";

const QUICK_AMOUNTS: Record<NetworkId, string[]> = { public: ["10", "50", "100", "500"], testnet: ["10", "25", "50", "100"] };

function useFreeBalance(): string | null {
  const { wallet, source } = useSession();
  const [free, setFree] = useState<string | null>(null);
  const account = wallet.account;

  useEffect(() => {
    setFree(null);
    if (!account) return;
    let cancelled = false;
    import("~/lib/stellar/buy")
      .then((buy) => { if (!cancelled) setFree(trimAmount(fromStroops(buy.spendable(account, source)))); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [account, source]);

  return free;
}

export function QuickAmounts() {
  const { networkId, source, amountText, setAmountText } = useSession();
  const free = useFreeBalance();
  const sign = source.dollar ? "$" : "";
  const canUseAll = Boolean(free && Number(free) > 0 && source.issuer);
  return (
    <div className="ask__foot">
      <div className="chips" role="group" aria-label="Quick amounts">
        {QUICK_AMOUNTS[networkId].map((value) => (
          <button key={value} type="button" className="chip" aria-pressed={amountText === value} onClick={() => setAmountText(value)}>{sign + value}</button>
        ))}
        {canUseAll && free && <button type="button" className="chip" aria-pressed={amountText === free} onClick={() => setAmountText(free)}>Max</button>}
      </div>
      {free && <p className="ask__balance">Available: {formatTokens(Number(free), null, locale()).text} {source.code}</p>}
    </div>
  );
}

export function AmountInput({ id }: { id: string }) {
  const { amountText, setAmountText } = useSession();
  return (
    <input
      className="choice choice--amount" id={id} name={id} inputMode="decimal" autoComplete="off"
      value={amountText} onChange={(event) => setAmountText(event.target.value, true)}
      style={{ width: "calc(" + Math.max(amountText.length, 1) + " * (1ch - 0.05em) + 0.84em)" }}
    />
  );
}

export function SourcePick({ verb, onClick }: { verb: string; onClick: () => void }) {
  const { source } = useSession();
  return (
    <button className="choice choice--pick" type="button" aria-haspopup="dialog" aria-label={verb + " " + source.label + ". Change"} onClick={onClick}>
      <SourceCoin source={source} />
      <span className="choice__text">{source.label}</span>
      <Icon name="down" size={18} />
    </button>
  );
}
