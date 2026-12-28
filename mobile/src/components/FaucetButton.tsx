import { Cta } from "@/components/Cta";
import type { FaucetState } from "@/hooks/usePlayWallet";
import { useSession } from "@/session";

const LABEL: Record<FaucetState, string> = {
  idle: "Get test XLM",
  busy: "Asking the faucet…",
  funded: "Test XLM added",
  full: "Already topped up",
  failed: "No answer. Try again"
};

export function FaucetButton() {
  const { wallet } = useSession();
  return <Cta label={LABEL[wallet.faucet]} busy={wallet.faucet === "busy"} onPress={wallet.fund} />;
}
