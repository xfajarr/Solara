import { NETWORKS } from "../../../app/lib/stellar/networks.ts";
import type { NetworkId } from "../../../app/lib/stellar/types.ts";
import { firstUsable } from "../../../app/lib/stellar/upstream.ts";

const TIMEOUT_MS = 12000;
const OWN_TIMEOUT_MS = 5000;

let own: { horizon?: string; rpc?: string } = {};

export function setOwnUpstreams(env: { HORIZON_RPC_URL?: string; RPC_URL?: string }): void {
  own = { horizon: env.HORIZON_RPC_URL, rpc: env.RPC_URL };
}

const patience = (base: string, open: string) => AbortSignal.timeout(base === open ? TIMEOUT_MS : OWN_TIMEOUT_MS);

export function horizonGet(network: NetworkId, path: string): Promise<Response> {
  const open = NETWORKS[network].horizon;
  return firstUsable([network === "public" ? own.horizon : undefined, open], (base) => fetch(base + path, { signal: patience(base, open) }));
}

export function rpcCall(body: string): Promise<Response> {
  const open = NETWORKS.public.sorobanRpc;
  return firstUsable([own.rpc, open], (base) => fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: patience(base, open) }));
}
