import { formatTokens, inWords, locale } from "~/lib/format";
import { trimAmount } from "~/lib/stellar/amounts";
import type { Asset } from "~/lib/stellar/types";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import type { Check, Finished } from "@/components/ConfirmSheet";
import type { OrderJob } from "@/hooks/useOrder";
import type { Transaction } from "@/hooks/useTransaction";

const amountOf = (asset: Asset, raw: string) => inWords(asset, formatTokens(Number(raw), null, locale()).text);

function check({ source, target, amount, quote, impact, plan }: OrderJob): Check {
  return {
    title: "Check your order",
    from: { label: "You pay", value: amount + " " + source.code },
    to: { label: "You get about", value: amountOf(target, quote.raw) },
    guard: { icon: "shield", text: "At least " + trimAmount(plan.destMin) + " " + target.code + ", or the order cancels itself." },
    impact,
    details: [
      ...(plan.needsTrustline ? [{ icon: "holdings" as const, text: "Stellar sets aside 0.5 XLM to hold " + target.code + "." }] : []),
      { icon: "fee", text: "Network fee: " + plan.maxFee + " XLM at most." },
      { icon: "clock", text: "Expires after 3 minutes." }
    ],
    sending: "Sending to Stellar…"
  };
}

function finished({ source, target, amount }: OrderJob, received: string | null): Finished {
  return { title: "Your order went through", text: received ? "You received " + amountOf(target, received) + "." : "You paid " + amount + " " + source.code + "." };
}

export function OrderSheet({ order }: { order: Transaction<OrderJob> }) {
  return order.stage && <ConfirmSheet stage={order.stage} check={check} finished={finished} onConfirm={order.confirm} onClose={order.close} />;
}
