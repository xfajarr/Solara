import { Account as SdkAccount, Asset as SdkAsset, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { fromStroops, minReceive, toStroops, trimAmount } from "./amounts.ts";
import type { Account, AssetRef, BalanceLine, Network, Outcome, Plan } from "./types.ts";

export const SLIPPAGE_BPS = 100;
export const MAX_FEE_PER_OPERATION = "10000";
export const ORDER_LIFETIME_SECONDS = 180;
export const ROUTER_MAX_FEE = 20000000n;
export const STOCK_MAX_FEE = 1000000n;

const BASE_RESERVE = 5000000n;
const XLM: AssetRef = { code: "XLM", issuer: null };

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const toAsset = (ref: AssetRef) => (ref.issuer ? new SdkAsset(ref.code, ref.issuer) : SdkAsset.native());

export function contractId(network: Network, ref: AssetRef): string {
  return toAsset(ref).contractId(network.passphrase);
}

export async function loadAccount(network: Network, address: string, signal?: AbortSignal): Promise<Account | null> {
  const response = await fetch(network.horizon + "/accounts/" + address, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Horizon responded " + response.status);
  return (await response.json()) as Account;
}

export function balanceLine(account: Account, ref: AssetRef): BalanceLine | null {
  return account.balances.find((line) => (ref.issuer
    ? line.asset_code === ref.code && line.asset_issuer === ref.issuer
    : line.asset_type === "native")) || null;
}

export function spendable(account: Account, ref: AssetRef, newEntries = 0): bigint {
  const line = balanceLine(account, ref);
  if (!line) return 0n;
  let free = toStroops(line.balance) - toStroops(line.selling_liabilities || "0");
  if (!ref.issuer) {
    const entries = account.subentry_count + (account.num_sponsoring || 0) - (account.num_sponsored || 0) + newEntries;
    free -= (2n + BigInt(entries)) * BASE_RESERVE;
  }
  return free > 0n ? free : 0n;
}

export type BuyRequest = { account: Account; source: AssetRef; target: AssetRef; amount: string };

type PlanRequest = BuyRequest & { quotedOut: string; slippageBps?: number; swapFee?: bigint; minOut?: string | null };

export function planBuy({ account, source, target, amount, quotedOut, slippageBps = SLIPPAGE_BPS, swapFee = BigInt(MAX_FEE_PER_OPERATION), minOut }: PlanRequest): Plan {
  const problems: string[] = [];
  const held = target.issuer ? balanceLine(account, target) : null;
  const needsTrustline = Boolean(target.issuer) && !held;
  if (held && held.is_authorized === false) {
    problems.push("The issuer has not approved your wallet to hold " + target.code + ".");
  }
  if (held && held.limit !== undefined && toStroops(held.limit) - toStroops(held.balance) < toStroops(quotedOut)) {
    problems.push("Your wallet has a limit on " + target.code + " that is too low for this order.");
  }

  const fee = swapFee + (needsTrustline ? BigInt(MAX_FEE_PER_OPERATION) : 0n);
  const send = toStroops(amount);
  const freeXlm = spendable(account, XLM, needsTrustline ? 1 : 0);
  if (!source.issuer) {
    if (freeXlm < send + fee) {
      const usable = freeXlm > fee ? freeXlm - fee : 0n;
      problems.push("You can spend up to " + trimAmount(fromStroops(usable)) + " XLM. The rest is the minimum balance Stellar keeps locked"
        + (needsTrustline ? ", including 0.5 XLM to hold " + target.code : "") + ".");
    }
  } else {
    const freeSource = spendable(account, source);
    if (freeSource < send) {
      problems.push("You have " + trimAmount(fromStroops(freeSource)) + " " + source.code + " available.");
    }
    if (freeXlm < fee) {
      problems.push(needsTrustline
        ? "You need about 0.5 XLM free to add " + target.code + " to your wallet, plus a small network fee."
        : "You need a little XLM for the network fee.");
    }
  }

  return {
    needsTrustline,
    destMin: minOut || minReceive(quotedOut, slippageBps),
    maxFee: trimAmount(fromStroops(fee)),
    problems
  };
}

export function buildBuyXdr({ network, account, source, target, amount, destMin, path, needsTrustline }: BuyRequest & { network: Network; destMin: string; path: AssetRef[]; needsTrustline: boolean }): string {
  const builder = new TransactionBuilder(new SdkAccount(account.account_id, account.sequence), {
    fee: MAX_FEE_PER_OPERATION,
    networkPassphrase: network.passphrase
  });
  if (needsTrustline) builder.addOperation(Operation.changeTrust({ asset: toAsset(target) }));
  builder.addOperation(Operation.pathPaymentStrictSend({
    sendAsset: toAsset(source),
    sendAmount: amount,
    destination: account.account_id,
    destAsset: toAsset(target),
    destMin,
    path: path.map(toAsset)
  }));
  return builder.setTimeout(ORDER_LIFETIME_SECONDS).build().toXdr();
}

export function buildTrustXdr(network: Network, account: Account, target: AssetRef): string {
  return new TransactionBuilder(new SdkAccount(account.account_id, account.sequence), { fee: MAX_FEE_PER_OPERATION, networkPassphrase: network.passphrase })
    .addOperation(Operation.changeTrust({ asset: toAsset(target) }))
    .setTimeout(ORDER_LIFETIME_SECONDS)
    .build()
    .toXdr();
}

export function transactionHash(network: Network, xdr: string): string {
  return Array.from(TransactionBuilder.fromXdr(xdr, network.passphrase).hash(), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function isSameTransaction(network: Network, builtXdr: string, signedXdr: string): boolean {
  return transactionHash(network, builtXdr) === transactionHash(network, signedXdr);
}

async function lookUp(network: Network, hash: string): Promise<Outcome | null> {
  const response = await fetch(network.horizon + "/transactions/" + hash, { signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Horizon responded " + response.status);
  const body = (await response.json()) as { successful: boolean };
  return body.successful ? { status: "success", hash } : { status: "failed", hash, codes: ["tx_failed"] };
}

export async function waitFor(network: Network, hash: string, seconds = ORDER_LIFETIME_SECONDS + 20): Promise<Outcome> {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    try {
      const found = await lookUp(network, hash);
      if (found) return found;
    } catch (error) {
      await pause(1000);
    }
    await pause(3000);
  }
  return { status: "expired", hash };
}

type SubmitResponse = { successful?: boolean; extras?: { result_codes?: { transaction: string; operations?: string[] } } };

export async function submit(network: Network, signedXdr: string): Promise<Outcome> {
  const hash = transactionHash(network, signedXdr);
  try {
    const response = await fetch(network.horizon + "/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ tx: signedXdr }),
      signal: AbortSignal.timeout(45000)
    });
    const body = (await response.json()) as SubmitResponse;
    if (response.ok && body.successful !== false) return { status: "success", hash };
    const codes = body.extras && body.extras.result_codes;
    if (response.status === 400 && codes) {
      return { status: "failed", hash, codes: [codes.transaction, ...(codes.operations || [])] };
    }
  } catch (error) {
    return waitFor(network, hash);
  }
  return waitFor(network, hash);
}

export async function receivedAmount(network: Network, hash: string, attempts = 8): Promise<string | null> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(network.horizon + "/transactions/" + hash + "/operations", { signal: AbortSignal.timeout(15000) });
      if (response.ok) {
        const body = (await response.json()) as { _embedded: { records: { type: string; amount: string }[] } };
        const swap = body._embedded.records.find((record) => record.type === "path_payment_strict_send");
        if (swap) return swap.amount;
      }
    } catch (error) {
      if (attempt === attempts - 1) return null;
    }
    await pause(1500);
  }
  return null;
}

const REASONS: Record<string, string> = {
  op_under_dest_min: "The price moved before your order went through, so it was cancelled. Nothing was swapped.",
  op_too_few_offers: "There were not enough sellers for this amount. Nothing was swapped.",
  op_underfunded: "Your balance was too low for this order. Nothing was swapped.",
  tx_insufficient_balance: "Your balance was too low for this order. Nothing was swapped.",
  op_low_reserve: "You need a little more XLM to hold a new asset. Nothing was swapped.",
  op_not_authorized: "The issuer has not approved your wallet to hold this asset.",
  op_src_not_authorized: "The issuer has frozen the asset you are paying with.",
  op_line_full: "Your wallet has a limit on this asset that is too low.",
  op_no_trust: "Your wallet is not set up to hold this asset yet. Try again.",
  tx_bad_seq: "Your wallet sent another transaction at the same moment. Try again.",
  tx_too_late: "The order expired before it reached the network. Nothing was swapped.",
  tx_bad_auth: "The signature did not match this account. Check which account is open in your wallet."
};

export function explain(codes: string[]): string {
  const known = codes.map((code) => REASONS[code]).find(Boolean);
  return known || "The network rejected the order (" + codes.filter(Boolean).join(", ") + "). Nothing was swapped.";
}

export type FaucetResult = "funded" | "full" | "failed";

export async function fundTestAccount(network: Network, address: string): Promise<FaucetResult> {
  if (!network.friendbot) return "failed";
  const response = await fetch(network.friendbot + "?addr=" + encodeURIComponent(address), { signal: AbortSignal.timeout(45000) });
  if (response.ok) return "funded";
  const detail = await response.json().then((body) => String((body as { detail?: unknown }).detail), () => "");
  return detail.includes("already funded") ? "full" : "failed";
}
