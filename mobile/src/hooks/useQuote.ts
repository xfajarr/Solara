import { priceImpact } from "~/lib/stellar/amounts";
import { quoteOne } from "~/lib/stellar/quotes";
import type { Asset, Network, Source, SwapRoute } from "~/lib/stellar/types";
import { useRemote } from "@/hooks/useRemote";

type Request = { network: Network; source: Source; target: Asset; amount: string | null; typed: boolean };
type Found = { route: SwapRoute | null; impact: number | null };

export type Quote = Found & { status: "idle" | "loading" | "ready" | "empty" | "error"; reload: () => void };

const TYPING_PAUSE_MS = 400;
const REFERENCE_AMOUNT = "1";
const NOTHING: Found = { route: null, impact: null };

async function loadQuote({ network, source, target }: Request, amount: string, signal: AbortSignal): Promise<Found> {
  const [route, reference] = await Promise.all([
    quoteOne(network, source, target, amount, signal),
    quoteOne(network, source, target, REFERENCE_AMOUNT, signal).catch(() => null)
  ]);
  const larger = Number(amount) > Number(REFERENCE_AMOUNT);
  return { route, impact: route && reference && larger ? priceImpact(Number(amount), route.out, Number(REFERENCE_AMOUNT), reference.out) : null };
}

export function useQuote(request: Request): Quote {
  const { network, source, target, amount, typed } = request;
  const swappable = amount !== null && target.id !== source.id && target.access === "quote";
  const key = swappable ? [network.id, source.id, target.id, amount].join("|") : null;
  const { status, data, reload } = useRemote(key, (signal) => loadQuote(request, amount as string, signal), { pauseMs: typed ? TYPING_PAUSE_MS : 0 });

  if (status !== "ready" || !data) return { ...NOTHING, status: status === "ready" ? "empty" : status, reload };
  return { ...data, status: data.route ? "ready" : "empty", reload };
}
