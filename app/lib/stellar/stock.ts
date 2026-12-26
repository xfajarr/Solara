import { Address, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { ROUTER_MAX_FEE } from "./buy.ts";
import { plain } from "./soroban.ts";
import type { AuthEntry, ContractCall } from "./soroban.ts";
import type { Network } from "./types.ts";

export const SODAX_ASSET_MANAGER = "CCGF33A4CO6D3BXFEKPXVCFCZBK76I3AQOZK6KIKRPAWAZR3632WHCJ3";

const CREATE_INTENT = "016f02e3";
const STELLAR_CHAIN = 27n;
const WORD = 64;
const LONGEST_ORDER_SECONDS = 900;
const OTHER_MOVE = "The order asks to move something other than your payment.";

export type Deposit = { address: string; sell: string; amountIn: bigint; minOut: bigint };

type Intent = { amountIn: bigint; minOut: bigint; deadline: bigint; partial: boolean; chain: bigint; refund: string; recipient: string };

export class StockOrderError extends Error {}

function intentIn(calldata: string): Intent | null {
  const at = calldata.indexOf(CREATE_INTENT);
  if (at < 0) return null;
  const start = at + CREATE_INTENT.length + WORD;
  const number = (from: number) => BigInt("0x" + (calldata.slice(from, from + WORD) || "0"));
  const field = (index: number) => number(start + index * WORD);
  const bytes = (index: number) => {
    const from = start + Number(field(index)) * 2;
    return calldata.slice(from + WORD, from + WORD + Number(number(from)) * 2);
  };
  return { amountIn: field(4), minOut: field(5), deadline: field(6), partial: field(7) !== 0n, chain: field(9), refund: bytes(10), recipient: bytes(11) };
}

export function depositProblem(call: ContractCall | undefined, entries: AuthEntry[], { address, sell, amountIn, minOut }: Deposit, now: number): string | null {
  if (!call || call.contract_address !== SODAX_ASSET_MANAGER || call.function_name !== "transfer") return "The order calls a contract Solara does not recognise.";
  const [from, token, amount, , data] = call.args;
  if (from?.address !== address || token?.address !== sell || amount?.u128 !== amountIn.toString()) return "The order does not match what you entered.";

  const [entry] = entries;
  if (entries.length !== 1 || entry.credentials !== "source_account" || JSON.stringify(entry.root_invocation.function.contract_fn) !== JSON.stringify(call)) return "The order asks for an approval Solara does not recognise.";
  let spent = 0n;
  for (const step of entry.root_invocation.sub_invocations) {
    const pay = step.function.contract_fn;
    if (!pay || step.sub_invocations.length || pay.contract_address !== sell || pay.function_name !== "transfer") return OTHER_MOVE;
    if (pay.args[0]?.address !== address || pay.args[1]?.address !== SODAX_ASSET_MANAGER) return OTHER_MOVE;
    spent += BigInt(pay.args[2]?.i128 ?? amountIn + 1n);
  }
  if (spent > amountIn) return "The order asks to spend more than you entered.";

  const intent = intentIn(data?.bytes || "");
  const wallet = new Address(address).toScVal().toXDR("hex");
  if (!intent || intent.recipient !== wallet || intent.refund !== wallet || intent.chain !== STELLAR_CHAIN) return "The order would not deliver to your wallet.";
  if (intent.amountIn !== amountIn || intent.minOut < minOut || intent.partial) return "The order's terms differ from the ones shown.";
  if (intent.deadline <= BigInt(now) || intent.deadline > BigInt(now + LONGEST_ORDER_SECONDS)) return "The order's expiry is not the one Solara asked for.";
  return null;
}

export function checkDeposit(network: Network, xdr: string, deposit: Deposit): void {
  const tx = TransactionBuilder.fromXdr(xdr, network.passphrase);
  const op = tx instanceof Transaction && tx.operations.length === 1 && tx.source === deposit.address && BigInt(tx.fee) <= ROUTER_MAX_FEE ? tx.operations[0] : null;
  if (!op || op.type !== "invokeHostFunction" || op.source) throw new StockOrderError("The order is not the single payment Solara expected.");
  const problem = depositProblem(plain(op.func).invoke_contract, plain(op.auth || []), deposit, Math.floor(Date.now() / 1000));
  if (problem) throw new StockOrderError(problem);
}
