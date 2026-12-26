import { settings } from "./settings.server";

const API = "https://api.sodax.com/v1/swaps";
const CHAIN = "stellar";
const ORDER_SECONDS = "600";
const TIMEOUT_MS = 20000;

export type StockIntent = Record<string, string | boolean>;
export type StockOrderRequest = { sell: string; buy: string; amountIn: string; minOut: string; address: string };
export type StockBuild = { xdr: string; intent: StockIntent; relay: string };
export type StockHandover = { hash: string; address: string; intent: StockIntent; relay: string };
export type StockStatus = { status: "pending" | "solved" | "failed"; message: string | null };

export class StockError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const key = settings().SODAX_API_KEY;
  if (!key) throw new StockError(503, "Stock buying is not set up on this server.");
  let response: Response;
  try {
    response = await fetch(API + path, {
      method: body ? "POST" : "GET",
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
  } catch (error) {
    throw new StockError(502, "SODAX could not be reached.");
  }
  const data = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (response.status === 401 || response.status === 403) throw new StockError(503, "SODAX rejected this server's key.");
  if (response.status === 429) throw new StockError(429, "Too many requests. Try again in a moment.");
  if (!response.ok || !data) throw new StockError(response.status === 400 ? 400 : 502, (data && data.message) || "SODAX responded " + response.status);
  return data;
}

export async function stockQuote(sell: string, buy: string, amountIn: string): Promise<string> {
  const quote = await call<{ quotedAmount: string }>("/quote", { tokenSrc: sell, tokenSrcChainKey: CHAIN, tokenDst: buy, tokenDstChainKey: CHAIN, amount: amountIn, quoteType: "exact_input" });
  return quote.quotedAmount;
}

export async function stockBuild({ sell, buy, amountIn, minOut, address }: StockOrderRequest): Promise<StockBuild> {
  const { deadline } = await call<{ deadline: string }>("/deadline?offsetSeconds=" + ORDER_SECONDS);
  const built = await call<{ tx: { data: string }; intent: StockIntent; relayData: { payload: string } }>("/intents", {
    srcChainKey: CHAIN, dstChainKey: CHAIN, inputToken: sell, outputToken: buy, inputAmount: amountIn, minOutputAmount: minOut,
    deadline, allowPartialFill: false, srcAddress: address, dstAddress: address
  });
  return { xdr: built.tx.data, intent: built.intent, relay: built.relayData.payload };
}

export async function stockSubmit({ hash, address, intent, relay }: StockHandover): Promise<void> {
  await call("/submit-tx", { txHash: hash, srcChainKey: CHAIN, walletAddress: address, intent, relayData: relay });
}

export async function stockStatus(hash: string): Promise<StockStatus> {
  const { data } = await call<{ data: { status: string; userMessage?: string; abandonedAt?: string } }>("/submit-tx/status?" + new URLSearchParams({ txHash: hash, srcChainKey: CHAIN }));
  if (data.status === "solved") return { status: "solved", message: null };
  if (data.status === "failed" || data.abandonedAt) return { status: "failed", message: data.userMessage || null };
  return { status: "pending", message: null };
}
