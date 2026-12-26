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
  waiting: number;
  byKind: Record<string, number>;
  byVenue: Record<string, number>;
  paid: { code: string; issuer: string | null; actions: number; amount: number }[];
  days: { day: string; wallets: number; newWallets: number; actions: number }[];
};
export type Waiting = { network: NetworkId; hash: string; first_seen: number };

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
  await forget(db, network, hash);
}

export async function wait(db: D1Database, network: NetworkId, hash: string, now: number): Promise<void> {
  await db.prepare("INSERT OR IGNORE INTO pending (network, hash, first_seen) VALUES (?, ?, ?)").bind(network, hash, now).run();
}

export async function forget(db: D1Database, network: NetworkId, hash: string): Promise<void> {
  await db.prepare("DELETE FROM pending WHERE network = ? AND hash = ?").bind(network, hash).run();
}

export async function waiting(db: D1Database, limit: number): Promise<Waiting[]> {
  return (await db.prepare("SELECT network, hash, first_seen FROM pending ORDER BY first_seen LIMIT ?").bind(limit).all<Waiting>()).results;
}

export async function recent(db: D1Database, network: NetworkId, wallet: string, limit: number): Promise<Entry[]> {
  const { results } = await db.prepare("SELECT * FROM activity WHERE network = ? AND wallet = ? ORDER BY at DESC LIMIT ?").bind(network, wallet, limit).all<Row>();
  return results.map(entryOf);
}

export async function stats(db: D1Database, network: NetworkId, now: number): Promise<Stats> {
  const count = (sql: string, ...values: unknown[]) => db.prepare(sql).bind(network, ...values).first<{ n: number }>().then((row) => row?.n ?? 0);
  const today = now - now % DAY;
  const grouped = (column: "kind" | "venue") => db.prepare("SELECT " + column + " AS name, COUNT(*) AS n FROM activity WHERE network = ? GROUP BY " + column).bind(network).all<{ name: string; n: number }>()
    .then(({ results }) => Object.fromEntries(results.map((row) => [row.name, row.n])));
  const [activeToday, active30Days, wallets, actions, waitingCount, byKind, byVenue, paid, days] = await Promise.all([
    count("SELECT COUNT(DISTINCT wallet) AS n FROM activity WHERE network = ? AND at >= ?", today),
    count("SELECT COUNT(DISTINCT wallet) AS n FROM activity WHERE network = ? AND at >= ?", now - 30 * DAY),
    count("SELECT COUNT(DISTINCT wallet) AS n FROM activity WHERE network = ?"),
    count("SELECT COUNT(*) AS n FROM activity WHERE network = ?"),
    count("SELECT COUNT(*) AS n FROM pending WHERE network = ?"),
    grouped("kind"),
    grouped("venue"),
    db.prepare("SELECT paid_code AS code, paid_issuer AS issuer, COUNT(*) AS actions, SUM(CAST(paid_amount AS REAL)) AS amount FROM activity WHERE network = ? AND paid_code IS NOT NULL GROUP BY paid_code, paid_issuer ORDER BY actions DESC")
      .bind(network).all<Stats["paid"][number]>(),
    db.prepare(
      "SELECT date(a.at, 'unixepoch') AS day, COUNT(DISTINCT a.wallet) AS wallets, COUNT(DISTINCT CASE WHEN date(f.first, 'unixepoch') = date(a.at, 'unixepoch') THEN a.wallet END) AS newWallets, COUNT(*) AS actions "
      + "FROM activity a JOIN (SELECT wallet, MIN(at) AS first FROM activity WHERE network = ?1 GROUP BY wallet) f ON f.wallet = a.wallet "
      + "WHERE a.network = ?1 AND a.at >= ?2 GROUP BY day ORDER BY day"
    ).bind(network, now - 30 * DAY).all<Stats["days"][number]>()
  ]);
  return { network, at: now, activeToday, active30Days, wallets, actions, waiting: waitingCount, byKind, byVenue, paid: paid.results, days: days.results };
}
