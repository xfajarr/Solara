import { TransactionBuilder, rpc } from "@stellar/stellar-sdk";
import type { xdr } from "@stellar/stellar-sdk";
import type { Network, NetworkId, Outcome } from "./types.ts";

const POLL_ATTEMPTS = 40;
const ANSWER_MS = 20000;
const BUSY_RETRIES = 3;
const BUSY_PAUSE_MS = 2000;
const BACKUP_RPC: Partial<Record<NetworkId, string>> = { public: "https://soroban-rpc.mainnet.stellar.gateway.fm" };

export type CallArg = { address?: string; i128?: string; u128?: string; bytes?: string };
export type ContractCall = { contract_address: string; function_name: string; args: CallArg[] };
export type AuthInvocation = { function: { contract_fn?: ContractCall }; sub_invocations: AuthInvocation[] };
export type AuthEntry = { credentials: unknown; root_invocation: AuthInvocation };

export const plain = (value: unknown) => JSON.parse(JSON.stringify(value, (key, item) => (typeof item === "bigint" ? item.toString() : item)));

function answered<T>(work: Promise<T>, ms: number): Promise<T> {
  return Promise.race([work, new Promise<never>((resolve, reject) => setTimeout(() => reject(new Error("Stellar did not answer in time")), ms))]);
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const codeOf = (sent: rpc.Api.SendTransactionResponse) => (sent.errorResult ? sent.errorResult.result.type.replace(/[A-Z]/g, (letter) => "_" + letter.toLowerCase()) : "tx_failed");

async function handOver(network: Network, signedXdr: string): Promise<{ server: rpc.Server; sent: rpc.Api.SendTransactionResponse }> {
  const transaction = TransactionBuilder.fromXdr(signedXdr, network.passphrase);
  const backup = BACKUP_RPC[network.id];
  let unreached: unknown;
  for (const url of backup ? [network.sorobanRpc, backup] : [network.sorobanRpc]) {
    const server = new rpc.Server(url);
    try {
      let sent = await answered(server.sendTransaction(transaction), ANSWER_MS);
      for (let retry = 0; sent.status === "TRY_AGAIN_LATER" && retry < BUSY_RETRIES; retry += 1) {
        await pause(BUSY_PAUSE_MS);
        sent = await answered(server.sendTransaction(transaction), ANSWER_MS);
      }
      return { server, sent };
    } catch (error) {
      unreached = error;
    }
  }
  throw unreached;
}

export async function sendContractCall(network: Network, signedXdr: string): Promise<{ outcome: Outcome; value: xdr.ScVal | undefined }> {
  const { server, sent } = await handOver(network, signedXdr);
  const hash = sent.hash;
  if (sent.status === "ERROR") return { outcome: { status: "failed", hash, codes: [codeOf(sent)] }, value: undefined };
  const done = await answered(server.pollTransaction(hash, { attempts: POLL_ATTEMPTS }), POLL_ATTEMPTS * 1000 + ANSWER_MS).catch(() => null);
  if (done && done.status === "SUCCESS") return { outcome: { status: "success", hash }, value: done.returnValue };
  if (done && done.status === "FAILED") return { outcome: { status: "failed", hash, codes: ["tx_failed"] }, value: undefined };
  return { outcome: { status: "expired", hash }, value: undefined };
}
