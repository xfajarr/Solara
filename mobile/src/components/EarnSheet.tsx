import { formatTokens, locale } from "~/lib/format";
import { fromStroops, trimAmount } from "~/lib/stellar/amounts";
import { EARN_MAX_FEE } from "~/lib/stellar/earn";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import type { Check, Finished, Term } from "@/components/ConfirmSheet";
import type { EarnJob } from "@/hooks/useEarn";
import type { Transaction } from "@/hooks/useTransaction";
import { useSession } from "@/session";

const FEE: Term = { icon: "fee", text: "Network fee: " + trimAmount(fromStroops(EARN_MAX_FEE)) + " XLM at most." };

const sumOf = ({ amount, source }: EarnJob) => formatTokens(Number(amount), null, locale()).text + " " + source.code;
const placeOf = ({ venue }: EarnJob) => venue.place + ", " + venue.name;

function check(job: EarnJob, testnet: boolean): Check {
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
  const pool = job.venue.kind === "pool";
  return {
    title: "Check your deposit",
    from: { label: "You deposit", value: sumOf(job) },
    to: { label: "Into", value: placeOf(job) },
    guard: testnet
      ? { icon: "shield", text: "This can only move " + sumOf(job) + " into this pool." }
      : { icon: "lock", text: "You can lose money. Solara does not run or insure this " + job.venue.kind + "." },
    details: [
      { icon: "verified", text: pool ? "Your " + job.source.code + " is lent to borrowers in this pool." : "Run by " + job.venue.place + ", which places most deposits elsewhere to earn." },
      { icon: "clock", text: pool ? "You can withdraw what is not lent out at any time." : "Withdrawals are paid from what is left in the vault, so a large one can wait." },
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
  const { testnet } = useSession();
  return earn.stage && <ConfirmSheet stage={earn.stage} check={(job) => check(job, testnet)} finished={finished} onConfirm={earn.confirm} onClose={earn.close} />;
}
