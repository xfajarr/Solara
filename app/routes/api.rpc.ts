import type { ActionFunctionArgs } from "react-router";
import { busy, callRpc, openRpc } from "~/lib/relay.server";

const ALLOWED = new Set(["getHealth", "getNetwork", "getLatestLedger", "getVersionInfo", "getFeeStats", "getLedgerEntries", "getEvents", "getTransaction", "getTransactions", "simulateTransaction", "sendTransaction"]);
const MAX_BODY = 256 * 1024;

const refuse = (status: number, error: string) => Response.json({ error }, { status });

export const loader = () => refuse(405, "Use POST.");

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") return refuse(405, "Use POST.");
  if (await busy(request)) return Response.redirect(openRpc(), 307);
  const body = await request.text();
  if (body.length > MAX_BODY) return refuse(413, "Too large.");
  let call: { method?: unknown } | null = null;
  try {
    call = JSON.parse(body) as { method?: unknown };
  } catch {
    return refuse(400, "Send JSON.");
  }
  if (!call || Array.isArray(call) || typeof call.method !== "string" || !ALLOWED.has(call.method)) return refuse(400, "Method not allowed.");
  return callRpc(body).catch(() => refuse(502, "The RPC did not answer."));
}
