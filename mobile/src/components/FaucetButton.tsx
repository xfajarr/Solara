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
  const { play } = useSession();
  return <Cta label={LABEL[play.faucet]} busy={play.faucet === "busy"} onPress={play.fund} />;
}
