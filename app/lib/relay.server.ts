import { settings } from "~/lib/settings.server";
import { NETWORKS } from "~/lib/stellar/networks";
import { firstUsable } from "~/lib/stellar/upstream";

const TIMEOUT_MS = 12000;
const OWN_TIMEOUT_MS = 5000;
const OPEN = NETWORKS.public;

const patience = (base: string, open: string) => AbortSignal.timeout(base === open ? TIMEOUT_MS : OWN_TIMEOUT_MS);

const keyOf = (address: string | undefined): string | null => (address ? new URL(address).pathname.split("/").filter(Boolean).pop() || null : null);

async function passOn(upstream: Response, secret: string | null): Promise<Response> {
  const text = await upstream.text();
  const body = secret ? text.split(secret).join("") : text;
  return new Response(body, { status: upstream.status, headers: { "Content-Type": upstream.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" } });
}

export async function busy(request: Request): Promise<boolean> {
  const limiter = settings().RELAY_LIMIT;
  if (!limiter) return false;
  return !(await limiter.limit({ key: request.headers.get("cf-connecting-ip") || "unknown" })).success;
}

export const openHorizon = (path: string): string => OPEN.horizon + path;
export const openRpc = (): string => OPEN.sorobanRpc;

export async function readHorizon(path: string): Promise<Response> {
  const own = settings().HORIZON_RPC_URL;
  const upstream = await firstUsable([own, OPEN.horizon], (base) => fetch(base + path, { signal: patience(base, OPEN.horizon) }));
  return passOn(upstream, keyOf(own));
}

export async function submitToHorizon(form: string): Promise<Response> {
  const upstream = await fetch(OPEN.horizon + "/transactions", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form, signal: AbortSignal.timeout(60000) });
  return passOn(upstream, null);
}

export async function callRpc(body: string): Promise<Response> {
  const own = settings().RPC_URL;
  const upstream = await firstUsable([own, OPEN.sorobanRpc], (base) => fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: patience(base, OPEN.sorobanRpc) }));
  return passOn(upstream, keyOf(own));
}
