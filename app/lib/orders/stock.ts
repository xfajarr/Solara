import type { StockBuild, StockHandover, StockStatus } from "~/lib/sodax.server";
import { fromStroops, toStroops } from "~/lib/stellar/amounts";
import { loadOffers } from "./offers";
import { NO_SELLERS, loadBuy, planFor } from "./plan";
import type { Job, PlaceOrder } from "./plan";

const PENDING_KEY = "solara.stock-order";
const PENDING_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const HANDOVER_TRIES = 4;
const CHECK_MS = 3000;
const FILL_CHECKS = 60;
const ARRIVAL_CHECKS = 8;

type Pending = StockHandover & { at: number };

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch("/api/stock/" + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "The server responded " + response.status);
  return data;
}

function remember(order: StockHandover | null): void {
  try {
    if (order) localStorage.setItem(PENDING_KEY, JSON.stringify({ ...order, at: Date.now() }));
    else localStorage.removeItem(PENDING_KEY);
  } catch (error) {
    return;
  }
}

function remembered(): Pending | null {
  try {
    const saved = JSON.parse(localStorage.getItem(PENDING_KEY) || "null") as Pending | null;
    return saved && Date.now() - saved.at < PENDING_MAX_AGE_MS ? saved : null;
  } catch (error) {
    return null;
  }
}

async function handOver(order: StockHandover): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await api("submit", order);
      return;
    } catch (error) {
      if (attempt === HANDOVER_TRIES) throw error;
      await pause(attempt * 2000);
    }
  }
}

async function filled({ hash }: StockHandover): Promise<StockStatus> {
  for (let check = 0; check < FILL_CHECKS; check += 1) {
    await pause(CHECK_MS);
    const found = await api<StockStatus>("status?hash=" + hash).catch(() => null);
    if (found && found.status !== "pending") {
      remember(null);
      return found;
    }
  }
  return { status: "pending", message: null };
}

async function arrived({ network, address, target }: Job, before: bigint): Promise<string | null> {
  const buy = await loadBuy();
  for (let check = 0; check < ARRIVAL_CHECKS; check += 1) {
    const account = await buy.loadAccount(network, address).catch(() => null);
    const line = account && buy.balanceLine(account, target);
    const gained = line ? toStroops(line.balance) - before : 0n;
    if (gained > 0n) return fromStroops(gained);
    await pause(CHECK_MS);
  }
  return null;
}

export function resumeStockOrder(): void {
  const saved = remembered();
  if (saved) handOver(saved).then(() => filled(saved)).catch(() => undefined);
}

export const stockOrder: PlaceOrder = async (job, shown, sign, onStep) => {
  const { network, address, source, target, amount, account } = job;
  const [buy, quotes, stock, soroban] = await Promise.all([loadBuy(), import("~/lib/stellar/quotes"), import("~/lib/stellar/stock"), import("~/lib/stellar/soroban")]);
  const quote = quotes.bestRoute(null, await loadOffers({ network, source, target, amount }));
  if (!quote || !quote.offer || quote.offer.venue !== "sodax") return { ok: false, message: NO_SELLERS };
  const plan = await planFor(job, quote);
  if (plan.problems.length) return { ok: false, message: plan.problems[0] };
  if (toStroops(plan.destMin) < toStroops(shown.destMin)) return { ok: false, quote, plan };

  if (plan.needsTrustline) {
    const added = await buy.submit(network, await sign(buy.buildTrustXdr(network, account, target)));
    if (added.status !== "success") return { ok: true, outcome: added, received: null };
  }

  const deposit = { address, sell: buy.contractId(network, source), amountIn: toStroops(amount), minOut: toStroops(shown.destMin) };
  const built = await api<StockBuild>("build", { address, sell: deposit.sell, buy: buy.contractId(network, target), amountIn: deposit.amountIn.toString(), minOut: deposit.minOut.toString() });
  stock.checkDeposit(network, built.xdr, deposit);
  const signed = await sign(built.xdr);
  const order = { hash: buy.transactionHash(network, signed), address, intent: built.intent, relay: built.relay };
  remember(order);
  onStep("sending");
  const { outcome } = await soroban.sendContractCall(network, signed);
  if (outcome.status === "failed") remember(null);
  if (outcome.status !== "success") return { ok: true, outcome, received: null };

  onStep("filling");
  const held = buy.balanceLine(account, target);
  try {
    await handOver(order);
  } catch (error) {
    return { ok: false, message: "Your payment was sent, but Solara could not pass the order on to SODAX. Reload this page and Solara tries again." };
  }
  const result = await filled(order);
  if (result.status === "pending") return { ok: false, message: "Your payment was sent and the order is still being filled. Look in Holdings in a few minutes." };
  if (result.status === "failed") {
    return { ok: false, message: (result.message || "Nobody filled the order at this price.") + " SODAX sends unfilled payments back after the order expires, about 10 minutes after you placed it." };
  }
  return { ok: true, outcome, received: await arrived(job, held ? toStroops(held.balance) : 0n) };
};
