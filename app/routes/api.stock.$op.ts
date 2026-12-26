import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { stockAccess, tooMany } from "~/lib/settings.server";
import { StockError, stockBuild, stockStatus, stockSubmit } from "~/lib/sodax.server";
import type { StockIntent } from "~/lib/sodax.server";

const MAX_BODY = 16 * 1024;
const MAX_INTENT_FIELDS = 20;
const MAX_FIELD_LENGTH = 300;
const CONTRACT = /^C[A-Z2-7]{55}$/;
const ACCOUNT = /^G[A-Z2-7]{55}$/;
const AMOUNT = /^[1-9]\d{0,18}$/;
const HASH = /^[0-9a-f]{64}$/;
const RELAY = /^0x[0-9a-fA-F]{2,8000}$/;

const refuse = (status: number, error: string) => Response.json({ error }, { status });
const answer = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });
const failure = (error: unknown) => (error instanceof StockError ? refuse(error.status, error.message) : refuse(500, "Something went wrong."));

function intentOf(value: unknown): StockIntent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const fields = Object.entries(value);
  const plain = fields.every(([, field]) => typeof field === "boolean" || (typeof field === "string" && field.length <= MAX_FIELD_LENGTH));
  return fields.length <= MAX_INTENT_FIELDS && plain ? (Object.fromEntries(fields) as StockIntent) : null;
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  if (params.op !== "status") return refuse(405, "Use POST.");
  const limited = await tooMany(request, "STOCK_LIMIT");
  if (limited) return limited;
  const hash = new URL(request.url).searchParams.get("hash") || "";
  if (!HASH.test(hash)) return refuse(400, "A transaction hash is required.");
  try {
    return answer(await stockStatus(hash));
  } catch (error) {
    return failure(error);
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.method !== "POST") return refuse(405, "Use POST.");
  const limited = await tooMany(request, "STOCK_LIMIT");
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
  const { address } = body;
  if (typeof address !== "string" || !ACCOUNT.test(address)) return refuse(400, "A Stellar account address is required.");

  try {
    if (params.op === "build") {
      if (stockAccess(request) !== "open") return refuse(451, "Stock tokens cannot be offered where you are.");
      const { sell, buy, amountIn, minOut } = body;
      if (typeof sell !== "string" || typeof buy !== "string" || !CONTRACT.test(sell) || !CONTRACT.test(buy) || sell === buy) return refuse(400, "Two different assets are required.");
      if (typeof amountIn !== "string" || typeof minOut !== "string" || !AMOUNT.test(amountIn) || !AMOUNT.test(minOut)) return refuse(400, "Amounts must be whole numbers of base units.");
      return answer(await stockBuild({ sell, buy, amountIn, minOut, address }));
    }
    if (params.op === "submit") {
      const { hash, relay } = body;
      const intent = intentOf(body.intent);
      if (typeof hash !== "string" || !HASH.test(hash)) return refuse(400, "A transaction hash is required.");
      if (!intent || typeof relay !== "string" || !RELAY.test(relay)) return refuse(400, "The order details are missing.");
      await stockSubmit({ hash, address, intent, relay });
      return answer({ ok: true });
    }
    return refuse(404, "Unknown operation.");
  } catch (error) {
    return failure(error);
  }
}
