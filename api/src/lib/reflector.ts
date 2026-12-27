import { Account, Contract, TransactionBuilder, scValToNative, xdr } from "@stellar/stellar-base";
import { NETWORKS } from "../../../app/lib/stellar/networks.ts";

const FOREX_ORACLE = "CBKGPWGKSKZF52CFHMTRR23TBWTPMRDIYZ4O2P5VS65BMHYH4DXMCJZC";
const READER = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const SCALE = 1e14;
const FRESH_FOR_SECONDS = 3600;
const TIMEOUT_MS = 12000;

type PriceData = { price: bigint; timestamp: bigint };

export async function dollarsPer(currency: string, now: number): Promise<number | null> {
  const network = NETWORKS.public;
  const asset = xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Other"), xdr.ScVal.scvSymbol(currency)]);
  const read = new TransactionBuilder(new Account(READER, "0"), { fee: "100", networkPassphrase: network.passphrase })
    .addOperation(new Contract(FOREX_ORACLE).call("lastprice", asset))
    .setTimeout(0)
    .build();
  const response = await fetch(network.sorobanRpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "simulateTransaction", params: { transaction: read.toXDR() } }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  const body = (await response.json()) as { result?: { results?: { xdr: string }[] } };
  const raw = body.result?.results?.[0]?.xdr;
  const found = raw ? (scValToNative(xdr.ScVal.fromXDR(raw, "base64")) as PriceData | null) : null;
  if (!found || now - Number(found.timestamp) > FRESH_FOR_SECONDS) return null;
  return Number(found.price) / SCALE;
}

export async function dollarRates(currencies: string[], now: number): Promise<Map<string, number>> {
  const rates = await Promise.all(currencies.map((currency) => dollarsPer(currency, now).catch(() => null)));
  return new Map(currencies.flatMap((currency, index) => (rates[index] === null ? [] : [[currency, rates[index] as number]])));
}
