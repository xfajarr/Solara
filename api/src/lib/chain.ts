import { fromStroops, toStroops, trimAmount } from "../../../app/lib/stellar/amounts.ts";
import { NETWORKS } from "../../../app/lib/stellar/networks.ts";
import type { NetworkId } from "../../../app/lib/stellar/types.ts";
import { SODAX_ASSET_MANAGER, venueAt } from "../../../app/lib/stellar/venues.ts";

export type Sum = { code: string; issuer: string | null; amount: string };
export type Action = { kind: "buy" | "deposit" | "withdraw"; venue: string; paid: Sum | null; got: Sum | null };
export type Proof = Action & { wallet: string; at: number };

type AssetFields = { asset_type?: string; asset_code?: string; asset_issuer?: string };
type Transfer = AssetFields & { type: string; from: string; to: string; amount: string };
export type Operation = AssetFields & {
  type: string;
  from?: string;
  to?: string;
  amount?: string;
  source_amount?: string;
  source_asset_type?: string;
  source_asset_code?: string;
  source_asset_issuer?: string;
  asset_balance_changes?: Transfer[];
};
type Transaction = { successful: boolean; source_account: string; created_at: string };

const TIMEOUT_MS = 12000;

const assetOf = ({ asset_type, asset_code, asset_issuer }: AssetFields) => (asset_type === "native" ? { code: "XLM", issuer: null } : { code: asset_code || "", issuer: asset_issuer || null });
const sameAsset = (a: AssetFields, b: AssetFields) => assetOf(a).code === assetOf(b).code && assetOf(a).issuer === assetOf(b).issuer;

function total(moves: Transfer[]): Sum {
  const stroops = moves.filter((move) => sameAsset(move, moves[0])).reduce((sum, move) => sum + toStroops(move.amount), 0n);
  return { ...assetOf(moves[0]), amount: trimAmount(fromStroops(stroops)) };
}

export function classify(wallet: string, operations: Operation[]): Action | null {
  for (const operation of operations) {
    if (operation.type === "path_payment_strict_send" && operation.from === wallet && operation.to === wallet) {
      return {
        kind: "buy",
        venue: "Stellar DEX",
        paid: { ...assetOf({ asset_type: operation.source_asset_type, asset_code: operation.source_asset_code, asset_issuer: operation.source_asset_issuer }), amount: trimAmount(operation.source_amount || "0") },
        got: { ...assetOf(operation), amount: trimAmount(operation.amount || "0") }
      };
    }
    if (operation.type !== "invoke_host_function") continue;
    const moves = (operation.asset_balance_changes || []).filter((move) => move.type === "transfer");
    const sent = moves.filter((move) => move.from === wallet);
    const received = moves.filter((move) => move.to === wallet);

    const placed = sent.filter((move) => venueAt(move.to));
    if (placed.length) return { kind: "deposit", venue: venueAt(placed[0].to) as string, paid: total(placed), got: null };
    const returned = received.filter((move) => venueAt(move.from));
    if (returned.length) return { kind: "withdraw", venue: venueAt(returned[0].from) as string, paid: null, got: total(returned) };
    const ordered = sent.filter((move) => move.to === SODAX_ASSET_MANAGER);
    if (ordered.length) return { kind: "buy", venue: "SODAX", paid: total(ordered), got: null };
    const bought = received.filter((move) => sent.length && !sameAsset(move, sent[0]));
    if (bought.length) return { kind: "buy", venue: "Router", paid: total(sent), got: total(bought) };
  }
  return null;
}

async function horizon<T>(network: NetworkId, path: string): Promise<T | null> {
  const response = await fetch(NETWORKS[network].horizon + path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Horizon responded " + response.status);
  return (await response.json()) as T;
}

export async function prove(network: NetworkId, hash: string): Promise<Proof | "missing" | "unknown"> {
  const transaction = await horizon<Transaction>(network, "/transactions/" + hash);
  if (!transaction) return "missing";
  if (!transaction.successful) return "unknown";
  const operations = await horizon<{ _embedded: { records: Operation[] } }>(network, "/transactions/" + hash + "/operations?limit=20");
  const action = operations ? classify(transaction.source_account, operations._embedded.records) : null;
  if (!action) return "unknown";
  return { ...action, wallet: transaction.source_account, at: Math.floor(Date.parse(transaction.created_at) / 1000) };
}
