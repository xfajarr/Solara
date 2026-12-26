import type { NetworkId } from "~/lib/stellar/types";

export type Sum = { code: string; issuer: string | null; amount: string };
export type ActivityEntry = { hash: string; wallet: string; kind: "buy" | "deposit" | "withdraw"; venue: string; at: number; paid: Sum | null; got: Sum | null };

const TRIES = 5;
const WAIT_MS = 3000;
const TIMEOUT_MS = 20000;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const post = (api: string, network: NetworkId, hash: string) => fetch(api + "/v1/activity", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ network, hash }), keepalive: true, signal: AbortSignal.timeout(TIMEOUT_MS)
}).catch(() => null);

export function announceActivity(api: string, network: NetworkId, hash: string): void {
  post(api, network, hash);
}

export async function reportActivity(api: string, network: NetworkId, hash: string): Promise<boolean> {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const response = await post(api, network, hash);
    if (response && response.status === 201) return true;
    if (response && response.status !== 202 && response.status < 500) return false;
    await pause(WAIT_MS);
  }
  return false;
}

export async function loadActivity(api: string, network: NetworkId, wallet: string, signal?: AbortSignal): Promise<ActivityEntry[]> {
  const response = await fetch(api + "/v1/activity?network=" + network + "&wallet=" + wallet, { signal });
  if (!response.ok) throw new Error("Activity responded " + response.status);
  return ((await response.json()) as { entries: ActivityEntry[] }).entries;
}
