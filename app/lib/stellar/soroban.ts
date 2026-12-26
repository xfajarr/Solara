import { TransactionBuilder, rpc } from "@stellar/stellar-sdk";
import type { xdr } from "@stellar/stellar-sdk";
import type { Network, Outcome } from "./types.ts";

const POLL_ATTEMPTS = 40;

export type CallArg = { address?: string; i128?: string; u128?: string; bytes?: string };
export type ContractCall = { contract_address: string; function_name: string; args: CallArg[] };
export type AuthInvocation = { function: { contract_fn?: ContractCall }; sub_invocations: AuthInvocation[] };
export type AuthEntry = { credentials: unknown; root_invocation: AuthInvocation };

export const plain = (value: unknown) => JSON.parse(JSON.stringify(value, (key, item) => (typeof item === "bigint" ? item.toString() : item)));

export async function sendContractCall(network: Network, signedXdr: string): Promise<{ outcome: Outcome; value: xdr.ScVal | undefined }> {
  const server = new rpc.Server(network.sorobanRpc);
  const sent = await server.sendTransaction(TransactionBuilder.fromXdr(signedXdr, network.passphrase));
  const hash = sent.hash;
  if (sent.status === "ERROR") return { outcome: { status: "failed", hash, codes: ["tx_failed"] }, value: undefined };
  const done = await server.pollTransaction(hash, { attempts: POLL_ATTEMPTS });
  if (done.status === "SUCCESS") return { outcome: { status: "success", hash }, value: done.returnValue };
  if (done.status === "FAILED") return { outcome: { status: "failed", hash, codes: ["tx_failed"] }, value: undefined };
  return { outcome: { status: "expired", hash }, value: undefined };
}
