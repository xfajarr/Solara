import { Account as SdkAccount, Address, BASE_FEE, Contract, TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { ORDER_LIFETIME_SECONDS } from "./buy.ts";
import { plain, sendContractCall } from "./soroban.ts";
import type { AuthEntry } from "./soroban.ts";
import type { Network, Outcome } from "./types.ts";
import type { EarnVenue } from "./venues.ts";

export type EarnMove = { network: Network; address: string; venue: EarnVenue; asset: string; amount: bigint; direction: "in" | "out" };
export type EarnPosition = { assets: bigint; exit: bigint };

type Spend = Omit<EarnMove, "network">;
type PoolPositions = { supply: Record<string, bigint> };
type PoolReserve = { config: { index: number }; data: { b_rate: bigint } };

export class EarnError extends Error {}

const POOL_SUPPLY = 0;
const POOL_WITHDRAW = 1;
const B_RATE_SCALE = 10n ** 12n;
const INSTRUCTION_LEEWAY = 3000000;

export const EARN_MAX_FEE = 5000000n;
const OTHER_MOVE = "This asks to move something other than your deposit.";

const i128 = (value: bigint) => nativeToScVal(value, { type: "i128" });
const party = (address: string) => new Address(address).toScVal();

function poolRequests(asset: string, amount: bigint, type: number): xdr.ScVal {
  const field = (key: string, val: xdr.ScVal) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(key), val });
  return xdr.ScVal.scvVec([xdr.ScVal.scvMap([field("address", party(asset)), field("amount", i128(amount)), field("request_type", xdr.ScVal.scvU32(type))])]);
}

export function callFor({ address, venue, asset, amount, direction }: Spend): { name: string; args: xdr.ScVal[] } {
  const me = party(address);
  if (venue.kind === "pool") return { name: "submit", args: [me, me, me, poolRequests(asset, amount, direction === "in" ? POOL_SUPPLY : POOL_WITHDRAW)] };
  return { name: direction === "in" ? "deposit" : "redeem", args: [i128(amount), me, me, me] };
}

export function earnAuthProblem(entries: AuthEntry[], spend: Spend): string | null {
  const { address, venue, asset, amount, direction } = spend;
  if (entries.length !== 1 || entries[0].credentials !== "source_account") return "This asks for an approval Solara does not recognise.";
  const { function: root, sub_invocations: moves } = entries[0].root_invocation;
  const call = root.contract_fn;
  if (!call || call.contract_address !== venue.contract || call.function_name !== callFor(spend).name) return "This calls a contract Solara does not recognise.";
  if (direction === "out") return moves.length ? OTHER_MOVE : null;
  if (moves.length !== 1 || moves[0].sub_invocations.length) return OTHER_MOVE;
  const pay = moves[0].function.contract_fn;
  if (!pay || pay.contract_address !== asset || pay.function_name !== "transfer") return OTHER_MOVE;
  if (pay.args[0]?.address !== address || pay.args[1]?.address !== venue.contract || pay.args[2]?.i128 !== amount.toString()) return "This does not match the deposit you asked for.";
  return null;
}

export async function prepareEarnMove(move: EarnMove): Promise<{ xdr: string; fee: bigint }> {
  const { network, address, venue, direction } = move;
  const server = new rpc.Server(network.sorobanRpc);
  const { name, args } = callFor(move);
  const draft = new TransactionBuilder(await server.getAccount(address), { fee: BASE_FEE, networkPassphrase: network.passphrase })
    .addOperation(new Contract(venue.contract).call(name, ...args))
    .setTimeout(ORDER_LIFETIME_SECONDS)
    .build();

  const simulated = await server.simulateTransaction(draft, { cpuInstructions: INSTRUCTION_LEEWAY });
  if (!rpc.Api.isSimulationSuccess(simulated) || !simulated.result || rpc.Api.isSimulationRestore(simulated)) {
    throw new EarnError(direction === "in" ? venue.place + " is not taking this deposit right now." : venue.place + " cannot pay out this withdrawal right now.");
  }
  const problem = earnAuthProblem(plain(simulated.result.auth), move);
  if (problem) throw new EarnError(problem);

  const ready = rpc.assembleTransaction(draft, simulated).build();
  const fee = BigInt(ready.fee);
  if (fee > EARN_MAX_FEE) throw new EarnError("The network fee for this is unusually high.");
  return { xdr: ready.toXdr(), fee };
}

export async function sendEarnMove(network: Network, signedXdr: string): Promise<Outcome> {
  return (await sendContractCall(network, signedXdr)).outcome;
}

async function read<T>(network: Network, address: string, contract: string, name: string, args: xdr.ScVal[]): Promise<T> {
  const draft = new TransactionBuilder(new SdkAccount(address, "0"), { fee: BASE_FEE, networkPassphrase: network.passphrase })
    .addOperation(new Contract(contract).call(name, ...args))
    .setTimeout(ORDER_LIFETIME_SECONDS)
    .build();
  const simulated = await new rpc.Server(network.sorobanRpc).simulateTransaction(draft);
  if (!rpc.Api.isSimulationSuccess(simulated) || !simulated.result) throw new EarnError("Could not read " + name + ".");
  return scValToNative(simulated.result.retval) as T;
}

export async function loadPosition(network: Network, address: string, venue: EarnVenue, asset: string): Promise<EarnPosition | null> {
  const me = party(address);
  if (venue.kind === "vault") {
    const shares = BigInt(await read<bigint>(network, address, venue.contract, "balance", [me]));
    if (shares <= 0n) return null;
    return { assets: BigInt(await read<bigint>(network, address, venue.contract, "convert_to_assets", [i128(shares)])), exit: shares };
  }
  const [positions, reserve] = await Promise.all([
    read<PoolPositions>(network, address, venue.contract, "get_positions", [me]),
    read<PoolReserve>(network, address, venue.contract, "get_reserve", [party(asset)])
  ]);
  const held = BigInt(positions.supply[reserve.config.index] ?? 0);
  if (held <= 0n) return null;
  const assets = held * BigInt(reserve.data.b_rate) / B_RATE_SCALE;
  return { assets, exit: assets * 2n };
}
