import { env } from "cloudflare:workers";

type Limiter = { limit(options: { key: string }): Promise<{ success: boolean }> };
type Settings = { SODAX_API_KEY?: string; WALLETCONNECT_PROJECT_ID?: string; API_ORIGIN?: string; QUOTE_LIMIT?: Limiter; STOCK_LIMIT?: Limiter; RELAY_LIMIT?: Limiter; HORIZON_RPC_URL?: string; RPC_URL?: string };

export type StockAccess = "open" | "restricted" | "off";

export type AppConfig = { stocks: StockAccess; walletConnectId: string | null; api: string | null; relay: boolean };

const NO_STOCK_TOKENS = new Set(["US", "CA", "GB", "CH", "CU", "BY", "IR", "KP", "RU", "SY", "UA", "SS", "SD", "MM", "VE"]);

export const settings = () => env as unknown as Settings;

export async function tooMany(request: Request, name: "QUOTE_LIMIT" | "STOCK_LIMIT"): Promise<Response | null> {
  const limiter = settings()[name];
  if (!limiter) return null;
  const { success } = await limiter.limit({ key: request.headers.get("cf-connecting-ip") || "unknown" });
  return success ? null : Response.json({ error: "Too many requests. Wait a minute and try again." }, { status: 429, headers: { "Retry-After": "60" } });
}

export function stockAccess(request: Request): StockAccess {
  if (!settings().SODAX_API_KEY) return "off";
  return NO_STOCK_TOKENS.has(request.headers.get("cf-ipcountry") || "") ? "restricted" : "open";
}

export function appConfig(request: Request): AppConfig {
  return { stocks: stockAccess(request), walletConnectId: settings().WALLETCONNECT_PROJECT_ID || null, api: settings().API_ORIGIN || null, relay: Boolean(settings().HORIZON_RPC_URL && settings().RPC_URL) };
}
