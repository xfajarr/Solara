import type { NetworkId } from "../../../app/lib/stellar/types.ts";
import type { Proof, Sum } from "./chain.ts";

type Row = {
  hash: string; wallet: string; kind: Proof["kind"]; venue: string; at: number;
  paid_code: string | null; paid_issuer: string | null; paid_amount: string | null;
  got_code: string | null; got_issuer: string | null; got_amount: string | null;
};
export type Entry = { hash: string; wallet: string; kind: Proof["kind"]; venue: string; at: number; paid: Sum | null; got: Sum | null };
export type Stats = {
  network: NetworkId;
  at: number;
  activeToday: number;
  active30Days: number;
  wallets: number;
  actions: number;
  byKind: Record<string, number>;
  days: { day: string; wallets: number; actions: number }[];
};

const DAY = 86400;
const sumOf = (code: string | null, issuer: string | null, amount: string | null): Sum | null => (code && amount ? { code, issuer, amount } : null);
const entryOf = (row: Row): Entry => ({
  hash: row.hash, wallet: row.wallet, kind: row.kind, venue: row.venue, at: row.at,
  paid: sumOf(row.paid_code, row.paid_issuer, row.paid_amount), got: sumOf(row.got_code, row.got_issuer, row.got_amount)
});

export async function record(db: D1Database, network: NetworkId, hash: string, proof: Proof, now: number): Promise<void> {
  await db.prepare(
    "INSERT OR IGNORE INTO activity (network, hash, wallet, kind, venue, paid_code, paid_issuer, paid_amount, got_code, got_issuer, got_amount, at, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(
    network, hash, proof.wallet, proof.kind, proof.venue,
    proof.paid?.code ?? null, proof.paid?.issuer ?? null, proof.paid?.amount ?? null,
    proof.got?.code ?? null, proof.got?.issuer ?? null, proof.got?.amount ?? null,
    proof.at, now
  ).run();
}

export async function recent(db: D1Database, network: NetworkId, wallet: string, limit: number): Promise<Entry[]> {
  const { results } = await db.prepare("SELECT * FROM activity WHERE network = ? AND wallet = ? ORDER BY at DESC LIMIT ?").bind(network, wallet, limit).all<Row>();
  return results.map(entryOf);
}

export async function stats(db: D1Database, network: NetworkId, now: number): Promise<Stats> {
  const count = (sql: string, ...values: unknown[]) => db.prepare(sql).bind(network, ...values).first<{ n: number }>().then((row) => row?.n ?? 0);
  const today = now - now % DAY;
  const [activeToday, active30Days, wallets, actions, kinds, days] = await Promise.all([
    count("SELECT COUNT(DISTINCT wallet) AS n FROM activity WHERE network = ? AND at >= ?", today),
    count("SELECT COUNT(DISTINCT wallet) AS n FROM activity WHERE network = ? AND at >= ?", now - 30 * DAY),
    count("SELECT COUNT(DISTINCT wallet) AS n FROM activity WHERE network = ?"),
    count("SELECT COUNT(*) AS n FROM activity WHERE network = ?"),
    db.prepare("SELECT kind, COUNT(*) AS n FROM activity WHERE network = ? GROUP BY kind").bind(network).all<{ kind: string; n: number }>(),
    db.prepare("SELECT date(at, 'unixepoch') AS day, COUNT(DISTINCT wallet) AS wallets, COUNT(*) AS actions FROM activity WHERE network = ? AND at >= ? GROUP BY day ORDER BY day")
      .bind(network, now - 30 * DAY).all<{ day: string; wallets: number; actions: number }>()
  ]);
  return { network, at: now, activeToday, active30Days, wallets, actions, byKind: Object.fromEntries(kinds.results.map((row) => [row.kind, row.n])), days: days.results };
}
