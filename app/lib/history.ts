import type { Sum } from "~/lib/activity";

type Movement = { type: string; asset_type: string; asset_code?: string; asset_issuer?: string; from: string; to: string; amount: string };

export type PaymentRecord = {
  id: string;
  type: string;
  transaction_hash: string;
  created_at: string;
  from?: string;
  to?: string;
  amount?: string;
  asset_type?: string;
  asset_code?: string;
  asset_issuer?: string;
  source_amount?: string;
  source_asset_type?: string;
  source_asset_code?: string;
  source_asset_issuer?: string;
  account?: string;
  funder?: string;
  starting_balance?: string;
  asset_balance_changes?: Movement[];
  transaction?: { fee_charged: string | number; memo?: string };
};

export type HistoryKind = "swap" | "sent" | "received" | "call";
export type HistoryEntry = { id: string; hash: string; at: number; kind: HistoryKind; paid: Sum | null; got: Sum | null; other: string | null; fee: string | null; memo: string | null };

const LIMIT = 50;
const STROOPS = 1e7;
const TIMEOUT_MS = 15000;

const sum = (type: string | undefined, code: string | undefined, issuer: string | undefined, amount: string): Sum =>
  (type === "native" ? { code: "XLM", issuer: null, amount } : { code: code || "?", issuer: issuer || null, amount });

function moved(record: PaymentRecord, me: string): Pick<HistoryEntry, "kind" | "paid" | "got" | "other"> | null {
  if (record.type === "create_account" && record.starting_balance) {
    const lumens = sum("native", undefined, undefined, record.starting_balance);
    return record.account === me ? { kind: "received", paid: null, got: lumens, other: record.funder || null } : { kind: "sent", paid: lumens, got: null, other: record.account || null };
  }
  if (record.type === "payment" && record.amount) {
    const amount = sum(record.asset_type, record.asset_code, record.asset_issuer, record.amount);
    return record.to === me ? { kind: "received", paid: null, got: amount, other: record.from || null } : { kind: "sent", paid: amount, got: null, other: record.to || null };
  }
  if (record.type.startsWith("path_payment") && record.amount && record.source_amount) {
    const paid = sum(record.source_asset_type, record.source_asset_code, record.source_asset_issuer, record.source_amount);
    const got = sum(record.asset_type, record.asset_code, record.asset_issuer, record.amount);
    if (record.from === me && record.to === me) return { kind: "swap", paid, got, other: null };
    return record.to === me ? { kind: "received", paid: null, got, other: record.from || null } : { kind: "sent", paid, got: null, other: record.to || null };
  }
  if (record.type === "invoke_host_function") {
    const transfers = (record.asset_balance_changes || []).filter((change) => change.type === "transfer");
    const out = transfers.find((change) => change.from === me);
    const back = transfers.find((change) => change.to === me);
    const paid = out ? sum(out.asset_type, out.asset_code, out.asset_issuer, out.amount) : null;
    const got = back ? sum(back.asset_type, back.asset_code, back.asset_issuer, back.amount) : null;
    return { kind: paid && got ? "swap" : paid ? "sent" : got ? "received" : "call", paid, got, other: paid && got ? null : out ? out.to : back ? back.from : null };
  }
  return null;
}

export function entryOf(record: PaymentRecord, me: string): HistoryEntry | null {
  const found = moved(record, me);
  if (!found) return null;
  return {
    id: record.id,
    hash: record.transaction_hash,
    at: Date.parse(record.created_at) / 1000,
    fee: record.transaction ? String(Number(record.transaction.fee_charged) / STROOPS) : null,
    memo: (record.transaction && record.transaction.memo) || null,
    ...found
  };
}

export async function loadHistory(horizon: string, address: string, signal?: AbortSignal): Promise<HistoryEntry[]> {
  const response = await fetch(horizon + "/accounts/" + address + "/payments?order=desc&limit=" + LIMIT + "&join=transactions", { signal: signal || AbortSignal.timeout(TIMEOUT_MS) });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error("Horizon responded " + response.status);
  const body = (await response.json()) as { _embedded: { records: PaymentRecord[] } };
  return body._embedded.records.flatMap((record) => entryOf(record, address) || []);
}
