import type { NetworkId } from "~/lib/stellar/types";

export type Sum = { code: string; issuer: string | null; amount: string };
export type ActivityEntry = { hash: string; wallet: string; kind: "buy" | "deposit" | "withdraw"; venue: string; at: number; paid: Sum | null; got: Sum | null };

const TRIES = 5;
const WAIT_MS = 3000;
const TIMEOUT_MS = 20000;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function reportActivity(api: string, network: NetworkId, hash: string): Promise<boolean> {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const response = await fetch(api + "/v1/activity", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ network, hash }), signal: AbortSignal.timeout(TIMEOUT_MS)
    }).catch(() => null);
    if (response && response.ok) return true;
    if (response && response.status !== 404 && response.status < 500) return false;
    await pause(WAIT_MS);
  }
  return false;
}

export async function loadActivity(api: string, network: NetworkId, wallet: string, signal?: AbortSignal): Promise<ActivityEntry[]> {
  const response = await fetch(api + "/v1/activity?network=" + network + "&wallet=" + wallet, { signal });
  if (!response.ok) throw new Error("Activity responded " + response.status);
  return ((await response.json()) as { entries: ActivityEntry[] }).entries;
}
