import { fromStroops, trimAmount } from "~/lib/stellar/amounts";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import type { Check, Finished } from "@/components/ConfirmSheet";
import type { Transaction } from "@/hooks/useTransaction";
import { TRUST_MAX_FEE } from "@/lib/signingRule";

const check = (): Check => ({
  title: "Add USDC",
  from: { label: "You add", value: "USDC" },
  to: { label: "Stellar sets aside", value: "0.5 XLM" },
  guard: { icon: "shield", text: "This only lets your wallet hold USDC." },
  details: [
    { icon: "fee", text: "Network fee: " + trimAmount(fromStroops(TRUST_MAX_FEE)) + " XLM at most." },
    { icon: "clock", text: "Expires after 3 minutes." }
  ],
  sending: "Sending to Stellar…"
});

const finished = (): Finished => ({ title: "USDC added", text: "Your wallet can now receive USDC." });

export function AddUsdcSheet({ adding }: { adding: Transaction<"usdc"> }) {
  return adding.stage && <ConfirmSheet stage={adding.stage} check={check} finished={finished} onConfirm={adding.confirm} onClose={adding.close} />;
}
