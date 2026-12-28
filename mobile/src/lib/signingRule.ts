import { Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { toStroops } from "../../../app/lib/stellar/amounts.ts";
import { MAX_FEE_PER_OPERATION } from "../../../app/lib/stellar/buy.ts";
import { USDC } from "../../../app/lib/stellar/catalog.ts";
import { callFor, earnAuthProblem } from "../../../app/lib/stellar/earn.ts";
import type { EarnMove } from "../../../app/lib/stellar/earn.ts";
import { NETWORKS } from "../../../app/lib/stellar/networks.ts";
import { plain } from "../../../app/lib/stellar/soroban.ts";
import type { AuthEntry, ContractCall } from "../../../app/lib/stellar/soroban.ts";
import type { AssetRef } from "../../../app/lib/stellar/types.ts";

export type BuyIntent = { flow: "buy"; source: AssetRef; target: AssetRef; amount: string; destMin: string; maxFee: bigint };
export type EarnIntent = { flow: "earn"; move: Omit<EarnMove, "network">; maxFee: bigint };
export type TrustIntent = { flow: "trust" };
export type Intent = BuyIntent | EarnIntent | TrustIntent;

export const TRUST_MAX_FEE = BigInt(MAX_FEE_PER_OPERATION);

type Request = { xdr: string; passphrase: string; address: string; intent: Intent };
type TrustLine = { line: Listed | object; limit: string };
type Listed = { isNative: () => boolean; code: string; issuer?: string };

const isAsset = (asset: Listed, ref: AssetRef) => (ref.issuer ? !asset.isNative() && asset.code === ref.code && asset.issuer === ref.issuer : asset.isNative());

function trustProblem({ line, limit }: TrustLine, ref: AssetRef): string | null {
  if (!("code" in line && isAsset(line, ref))) return "It adds a different asset";
  return toStroops(limit) > 0n ? null : "It removes an asset";
}

function addUsdcProblem({ operations }: Transaction): string | null {
  const [operation] = operations;
  if (operations.length !== 1 || operation.type !== "changeTrust") return "It does something other than adding USDC";
  return trustProblem(operation, USDC);
}

function buyProblem({ operations }: Transaction, address: string, intent: BuyIntent): string | null {
  const swaps = operations.filter((operation) => operation.type === "pathPaymentStrictSend");
  const trusts = operations.filter((operation) => operation.type === "changeTrust");
  if (swaps.length !== 1 || trusts.length > 1 || swaps.length + trusts.length !== operations.length) return "It does something other than this buy";
  const [swap] = swaps;
  if (swap.destination !== address) return "It pays a different account";
  if (!isAsset(swap.sendAsset, intent.source) || !isAsset(swap.destAsset, intent.target)) return "It swaps a different asset";
  if (toStroops(swap.sendAmount) !== toStroops(intent.amount) || toStroops(swap.destMin) !== toStroops(intent.destMin)) return "Its amounts are not the ones shown";
  return trusts.length ? trustProblem(trusts[0], intent.target) : null;
}

function earnProblem({ operations }: Transaction, { move }: EarnIntent, address: string): string | null {
  const [operation] = operations;
  if (operations.length !== 1 || operation.type !== "invokeHostFunction") return "It does something other than this deposit or withdrawal";
  if (move.address !== address) return "It moves money of a different account";
  const call = (plain(operation.func) as { invoke_contract?: ContractCall }).invoke_contract;
  const expected = callFor(move);
  const isCall = call && call.contract_address === move.venue.contract && call.function_name === expected.name && JSON.stringify(call.args) === JSON.stringify(plain(expected.args));
  if (!isCall) return "It calls a contract in a way Solara did not ask for";
  return earnAuthProblem(plain(operation.auth ?? []) as AuthEntry[], move);
}

export function signingProblem({ xdr, passphrase, address, intent }: Request): string | null {
  if (passphrase !== NETWORKS.public.passphrase) return "This wallet only signs on Mainnet";
  const transaction = TransactionBuilder.fromXdr(xdr, passphrase);
  if (!(transaction instanceof Transaction)) return "It is wrapped in a fee-bump";
  if (transaction.source !== address) return "It is for a different account";
  if (BigInt(transaction.fee) > (intent.flow === "trust" ? TRUST_MAX_FEE : intent.maxFee)) return "Its network fee is above the limit";
  if (transaction.operations.some((operation) => operation.source && operation.source !== address)) return "It acts for a different account";
  if (intent.flow === "trust") return addUsdcProblem(transaction);
  return intent.flow === "buy" ? buyProblem(transaction, address, intent) : earnProblem(transaction, intent, address);
}
