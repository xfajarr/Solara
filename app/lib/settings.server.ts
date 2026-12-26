import { env } from "cloudflare:workers";

type Settings = { SODAX_API_KEY?: string; WALLETCONNECT_PROJECT_ID?: string };

export type StockAccess = "open" | "restricted" | "off";

export type AppConfig = { stocks: StockAccess; walletConnectId: string | null };

const NO_STOCK_TOKENS = new Set(["US", "CA", "GB", "CH", "CU", "BY", "IR", "KP", "RU", "SY", "UA", "SS", "SD", "MM", "VE"]);

export const settings = () => env as unknown as Settings;

export function stockAccess(request: Request): StockAccess {
  if (!settings().SODAX_API_KEY) return "off";
  return NO_STOCK_TOKENS.has(request.headers.get("cf-ipcountry") || "") ? "restricted" : "open";
}

export function appConfig(request: Request): AppConfig {
  return { stocks: stockAccess(request), walletConnectId: settings().WALLETCONNECT_PROJECT_ID || null };
}
