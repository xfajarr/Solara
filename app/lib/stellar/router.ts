import { Address, BASE_FEE, Contract, TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { fromStroops } from "./amounts.ts";
import { ORDER_LIFETIME_SECONDS, ROUTER_MAX_FEE } from "./buy.ts";
import { plain, sendContractCall } from "./soroban.ts";
import type { AuthEntry } from "./soroban.ts";
import type { Network, Outcome } from "./types.ts";

const ROUTER_FUNCTION = "execute_strategy";
const OTHER_MOVE = "The route asks to move something other than your payment.";

export type RouterSwap = { network: Network; address: string; sell: string; buy: string; amountIn: bigint; route: string; minOut: bigint };

type Spend = { router: string; address: string; sell: string; buy: string; amountIn: bigint };

export class RouterError extends Error {}

const bytesOf = (base64: string) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

export function authProblem(entries: AuthEntry[], { router, address, sell, buy, amountIn }: Spend): string | null {
  if (entries.length !== 1 || entries[0].credentials !== "source_account") return "The route asks for an approval Solara does not recognise.";
  const { function: root, sub_invocations: transfers } = entries[0].root_invocation;
  const call = root.contract_fn;
  if (!call || call.contract_address !== router || call.function_name !== ROUTER_FUNCTION) return "The route calls a contract Solara does not recognise.";
  if (call.args[0]?.address !== address || call.args[1]?.i128 !== amountIn.toString()) return "The route does not match your order.";
  let spent = 0n;
  for (const step of transfers) {
    const pay = step.function.contract_fn;
    if (!pay || step.sub_invocations.length || pay.args[0]?.address !== address) return OTHER_MOVE;
    if (pay.contract_address === buy && pay.function_name === "trust" && pay.args.length === 1) continue;
    if (pay.contract_address !== sell || pay.function_name !== "transfer") return OTHER_MOVE;
    spent += BigInt(pay.args[2]?.i128 ?? amountIn + 1n);
  }
  return spent > amountIn ? "The route asks to spend more than your order." : null;
}

export async function prepareRouterSwap({ network, address, sell, buy, amountIn, route, minOut }: RouterSwap): Promise<{ xdr: string; expected: string }> {
  const bytes = bytesOf(route);
  const declared = scValToNative(xdr.ScVal.fromXDR(bytes as never)) as { amounts?: bigint[] };
  const declaredMin = (declared.amounts || []).reduce((sum, amount) => sum + BigInt(amount), 0n);
  if (declaredMin < minOut) throw new RouterError("The route's minimum is lower than the one shown.");

  const server = new rpc.Server(network.sorobanRpc);
  const swap = new Contract(network.router).call(ROUTER_FUNCTION, new Address(address).toScVal(), nativeToScVal(amountIn, { type: "i128" }), xdr.ScVal.scvBytes(bytes as never));
  const draft = new TransactionBuilder(await server.getAccount(address), { fee: BASE_FEE, networkPassphrase: network.passphrase })
    .addOperation(swap)
    .setTimeout(ORDER_LIFETIME_SECONDS)
    .build();

  const simulated = await server.simulateTransaction(draft);
  if (!rpc.Api.isSimulationSuccess(simulated) || !simulated.result || rpc.Api.isSimulationRestore(simulated)) throw new RouterError("The route could not be checked on the network.");

  const problem = authProblem(plain(simulated.result.auth), { router: network.router, address, sell, buy, amountIn });
  if (problem) throw new RouterError(problem);

  const expected = BigInt(scValToNative(simulated.result.retval));
  if (expected < minOut) throw new RouterError("The price moved below the minimum shown.");

  const ready = rpc.assembleTransaction(draft, simulated).build();
  if (BigInt(ready.fee) > ROUTER_MAX_FEE) throw new RouterError("The network fee for this route is unusually high.");
  return { xdr: ready.toXdr(), expected: fromStroops(expected) };
}

export async function sendRouterSwap(network: Network, signedXdr: string): Promise<{ outcome: Outcome; received: string | null }> {
  const { outcome, value } = await sendContractCall(network, signedXdr);
  return { outcome, received: value ? fromStroops(BigInt(scValToNative(value))) : null };
}
