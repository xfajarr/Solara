import { useState } from "react";
import { Icon } from "~/components/Icon";
import type { FaucetResult } from "~/lib/stellar/buy";
import { useSession } from "~/session";

type FaucetState = "idle" | "busy" | FaucetResult;

const LABEL: Record<FaucetState, string> = {
  idle: "Get test XLM",
  busy: "Asking the faucet…",
  funded: "Test XLM added",
  full: "Already topped up",
  failed: "No answer. Try again"
};

export function FaucetBanner() {
  const { testnet, wallet } = useSession();
  const [state, setState] = useState<FaucetState>("idle");
  if (!testnet) return null;

  const claim = async () => {
    if (!wallet.address) return wallet.connect();
    setState("busy");
    setState(await wallet.fund());
  };

  return (
    <div className="banner banner--faucet">
      <span>Testnet demo. Play money with no real value.</span>
      <button type="button" className="faucet" disabled={state === "busy"} onClick={claim}>
        <Icon name="drop" size={18} />
        <span role="status">{LABEL[state]}</span>
      </button>
    </div>
  );
}
