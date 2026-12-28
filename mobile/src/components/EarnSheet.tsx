import { formatTokens, locale } from "~/lib/format";
import { fromStroops, trimAmount } from "~/lib/stellar/amounts";
import { EARN_MAX_FEE } from "~/lib/stellar/earn";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import type { Check, Finished, Term } from "@/components/ConfirmSheet";
import type { EarnJob } from "@/hooks/useEarn";
import type { Transaction } from "@/hooks/useTransaction";

const FEE: Term = { icon: "fee", text: "Network fee: " + trimAmount(fromStroops(EARN_MAX_FEE)) + " XLM at most." };

const sumOf = ({ amount, source }: EarnJob) => formatTokens(Number(amount), null, locale()).text + " " + source.code;
const placeOf = ({ venue }: EarnJob) => venue.place + ", " + venue.name;

function check(job: EarnJob): Check {
  if (job.direction === "out") {
    return {
      title: "Check your withdrawal",
      from: { label: "You withdraw about", value: sumOf(job) },
      to: { label: "From", value: placeOf(job) },
      guard: { icon: "shield", text: "Everything you have there comes back to your wallet." },
      details: [FEE],
      sending: "Withdrawing…"
    };
  }
  return {
    title: "Check your deposit",
    from: { label: "You deposit", value: sumOf(job) },
    to: { label: "Into", value: placeOf(job) },
    guard: { icon: "shield", text: "This can only move " + sumOf(job) + " into this pool." },
    details: [
      { icon: "verified", text: "Your " + job.source.code + " is lent to borrowers in this pool." },
      { icon: "clock", text: "You can withdraw what is not lent out at any time." },
      FEE
    ],
    sending: "Depositing…"
  };
}

function finished(job: EarnJob): Finished {
  if (job.direction === "out") return { title: "Your money is back", text: "About " + sumOf(job) + " is in your wallet again." };
  return { title: "Your deposit is in", text: sumOf(job) + " now earns in " + placeOf(job) + "." };
}

export function EarnSheet({ earn }: { earn: Transaction<EarnJob> }) {
  return earn.stage && <ConfirmSheet stage={earn.stage} check={check} finished={finished} onConfirm={earn.confirm} onClose={earn.close} />;
}
