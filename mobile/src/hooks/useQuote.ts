import { bestRoute, quoteOne } from "~/lib/stellar/quotes";
import type { Asset, Network, Source, SwapRoute } from "~/lib/stellar/types";
import { useRemote } from "@/hooks/useRemote";
import { loadOffers } from "@/lib/offers";

type Request = { network: Network; source: Source; target: Asset; amount: string | null; typed: boolean };

export type Quote = { status: "idle" | "loading" | "ready" | "empty" | "error"; route: SwapRoute | null; reload: () => void };

const TYPING_PAUSE_MS = 400;

export function useQuote({ network, source, target, amount, typed }: Request): Quote {
  const swappable = amount !== null && target.id !== source.id && target.access !== "issuer";
  const key = swappable ? [network.id, source.id, target.id, amount].join("|") : null;
  const pauseMs = typed ? TYPING_PAUSE_MS : 0;

  const classic = useRemote(target.access === "quote" ? key : null, (signal) => quoteOne(network, source, target, amount as string, signal), { pauseMs });
  const offers = useRemote(network.id === "public" ? key : null, (signal) => loadOffers(network, source, target, amount as string, signal), { pauseMs });

  const route = bestRoute(classic.status === "ready" ? classic.data ?? null : null, offers.status === "ready" ? offers.data ?? [] : []);
  const statuses = [classic.status, offers.status];
  const reload = () => {
    classic.reload();
    offers.reload();
  };

  if (key === null) return { status: "idle", route: null, reload };
  if (route) return { status: "ready", route, reload };
  if (statuses.includes("loading")) return { status: "loading", route: null, reload };
  return { status: statuses.includes("error") ? "error" : "empty", route: null, reload };
}
