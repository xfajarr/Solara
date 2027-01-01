import type { ActionFunctionArgs } from "react-router";
import { offersFor } from "~/lib/offers.server";
import type { Leg } from "~/lib/offers.server";
import { stockAccess, tooMany } from "~/lib/settings.server";
import { parseAmount } from "~/lib/stellar/amounts";

const MAX_BODY = 4 * 1024;
const CODE = /^[A-Za-z0-9]{1,12}$/;
const ISSUER = /^G[A-Z2-7]{55}$/;
const CONTRACT = /^C[A-Z2-7]{55}$/;

const refuse = (status: number, error: string) => Response.json({ error }, { status });

function legOf(value: unknown): Leg | null {
  if (!value || typeof value !== "object") return null;
  const { code, issuer, contract } = value as Record<string, unknown>;
  if (typeof code !== "string" || !CODE.test(code)) return null;
  if (issuer !== null && (typeof issuer !== "string" || !ISSUER.test(issuer))) return null;
  if (typeof contract !== "string" || !CONTRACT.test(contract)) return null;
  return { code, issuer, contract };
}

export const loader = () => refuse(405, "Use POST.");

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") return refuse(405, "Use POST.");
  const limited = await tooMany(request, "QUOTE_LIMIT");
  if (limited) return limited;
  const text = await request.text();
  if (text.length > MAX_BODY) return refuse(413, "Request is too large.");
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch (error) {
    return refuse(400, "Body must be JSON.");
  }
  if (!body || typeof body !== "object") return refuse(400, "Body must be an object.");

  const { network } = body;
  const sell = legOf(body.sell);
  const buy = legOf(body.buy);
  const amount = typeof body.amount === "string" ? parseAmount(body.amount) : null;
  if (network !== "public" && network !== "testnet") return refuse(400, "Unknown network.");
  if (!sell || !buy || sell.contract === buy.contract) return refuse(400, "Two different assets are required.");
  if (!amount) return refuse(400, "Amount must be a number above zero.");

  try {
    return Response.json({ offers: await offersFor({ network, sell, buy, amount }, stockAccess(request) === "open") }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return refuse(502, "Couldn't get a price.");
  }
}
