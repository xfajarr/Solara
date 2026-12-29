import assert from "node:assert/strict";
import { Account, Asset, Keypair, LiquidityPoolAsset, Operation, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { toStroops } from "../app/lib/stellar/amounts.ts";
import { buildBuyXdr, buildTrustXdr, contractId, planBuy } from "../app/lib/stellar/buy.ts";
import { ASSETS, SOURCES } from "../app/lib/stellar/catalog.ts";
import { EARN_MAX_FEE, callFor } from "../app/lib/stellar/earn.ts";
import { NETWORKS } from "../app/lib/stellar/networks.ts";
import { venuesFor } from "../app/lib/stellar/venues.ts";
import { assertSecureRandom } from "./src/lib/secureRandom.ts";
import { attachSignature } from "./src/lib/attachSignature.ts";
import { TRUST_MAX_FEE, signingProblem } from "./src/lib/signingRule.ts";

const mainnet = NETWORKS.public;
const passphrase = mainnet.passphrase;
const me = Keypair.random().publicKey();
const other = Keypair.random().publicKey();
const xlm = SOURCES.find((source) => source.code === "XLM");
const usdc = SOURCES.find((source) => source.code === "USDC");
const target = ASSETS.find((asset) => asset.code === "USDY");
const assetOf = (ref) => (ref.issuer ? new Asset(ref.code, ref.issuer) : Asset.native());

const account = { account_id: me, sequence: "1", subentry_count: 0, balances: [{ asset_type: "native", balance: "100.0000000" }] };
const amount = "1";
const plan = planBuy({ account, source: xlm, target, amount, quotedOut: "0.0950000" });
assert.deepEqual(plan.problems, []);
const buy = { flow: "buy", source: xlm, target, amount, destMin: plan.destMin, maxFee: toStroops(plan.maxFee) };
const buyXdr = (patch = {}) => buildBuyXdr({ network: mainnet, account, source: xlm, target, amount, destMin: plan.destMin, path: [], needsTrustline: true, ...patch });

const problem = (xdr, intent = buy, patch = {}) => signingProblem({ xdr, passphrase, address: me, intent, ...patch });
const accepted = (name, ...request) => assert.equal(problem(...request), null, name);
const refused = (name, reason, ...request) => assert.match(problem(...request) ?? "accepted", reason, name);

const build = (operations, { source = me, fee = "100", network = passphrase } = {}) =>
  operations.reduce((builder, operation) => builder.addOperation(operation), new TransactionBuilder(new Account(source, "1"), { fee, networkPassphrase: network })).setTimeout(180).build();
const swap = (patch = {}) => Operation.pathPaymentStrictSend({ sendAsset: assetOf(xlm), sendAmount: amount, destination: me, destAsset: assetOf(target), destMin: plan.destMin, path: [], ...patch });

accepted("a buy that adds the asset", buyXdr());
accepted("a buy of an asset already held", buyXdr({ needsTrustline: false }));
refused("the testnet passphrase", /only signs on Mainnet/, buyXdr(), buy, { passphrase: NETWORKS.testnet.passphrase });
refused("another transaction source", /different account/, build([swap()], { source: other }).toXdr());
refused("a fee over the plan's cap", /fee is above/, build([swap()], { fee: String(buy.maxFee + 1n) }).toXdr());
refused("a payment", /other than this buy/, build([Operation.payment({ destination: other, asset: Asset.native(), amount })]).toXdr());
refused("a payment next to the buy", /other than this buy/, build([swap(), Operation.payment({ destination: other, asset: Asset.native(), amount })]).toXdr());
refused("setOptions", /other than this buy/, build([Operation.setOptions({ signer: { ed25519PublicKey: other, weight: 255 } })]).toXdr());
refused("two buys", /other than this buy/, build([swap(), swap()]).toXdr());
refused("only a trustline", /other than this buy/, build([Operation.changeTrust({ asset: assetOf(target) })]).toXdr());
refused("an operation for another source", /acts for a different account/, build([swap({ source: other })]).toXdr());
refused("a buy paid out to someone else", /pays a different account/, build([swap({ destination: other })]).toXdr());
refused("a larger amount", /amounts are not/, build([swap({ sendAmount: "2" })]).toXdr());
refused("a lower minimum", /amounts are not/, build([swap({ destMin: "0.0000001" })]).toXdr());
refused("another asset paid", /different asset/, build([swap({ sendAsset: assetOf(usdc) })]).toXdr());
refused("another asset bought", /different asset/, build([swap({ destAsset: assetOf(usdc) })]).toXdr());
refused("a trustline to another asset", /adds a different asset/, build([Operation.changeTrust({ asset: assetOf(usdc) }), swap()]).toXdr());
refused("a buy that removes the asset", /removes an asset/, build([Operation.changeTrust({ asset: assetOf(target), limit: "0" }), swap()]).toXdr());

const add = { flow: "trust" };
const trust = (asset = assetOf(usdc), patch = {}) => Operation.changeTrust({ asset, ...patch });
const trustXdr = buildTrustXdr(mainnet, account, usdc);
const poolLine = new LiquidityPoolAsset(Asset.native(), assetOf(usdc), 30);
accepted("adding USDC", trustXdr, add);
accepted("adding USDC with a limit", build([trust(undefined, { limit: "0.0000001" })]).toXdr(), add);
refused("adding a different asset", /adds a different asset/, build([trust(assetOf(target))]).toXdr(), add);
refused("adding USDC from another issuer", /adds a different asset/, build([trust(new Asset("USDC", other))]).toXdr(), add);
refused("removing USDC", /removes an asset/, build([trust(undefined, { limit: "0" })]).toXdr(), add);
refused("adding USDC twice", /other than adding USDC/, build([trust(), trust()]).toXdr(), add);
refused("adding USDC next to a payment", /other than adding USDC/, build([trust(), Operation.payment({ destination: other, asset: Asset.native(), amount })]).toXdr(), add);
refused("a liquidity-pool line", /adds a different asset/, build([trust(poolLine)]).toXdr(), add);
refused("a buy sent as adding USDC", /other than adding USDC/, build([swap()]).toXdr(), add);
refused("adding USDC over the fee cap", /fee is above/, build([trust()], { fee: String(TRUST_MAX_FEE + 1n) }).toXdr(), add);
refused("adding USDC on testnet", /only signs on Mainnet/, trustXdr, add, { passphrase: NETWORKS.testnet.passphrase });
refused("adding USDC to another account", /different account/, build([trust()], { source: other }).toXdr(), add);
refused("adding USDC for another source", /acts for a different account/, build([trust(undefined, { source: other })]).toXdr(), add);

const payer = Keypair.random();
const inner = build([swap()]);
inner.sign(payer);
refused("a fee-bump", /fee-bump/, TransactionBuilder.buildFeeBumpTransaction(payer, "1000", inner, passphrase).toXdr());

const outer = build([trust()]);
outer.sign(payer);
refused("adding USDC in a fee-bump", /fee-bump/, TransactionBuilder.buildFeeBumpTransaction(payer, "1000", outer, passphrase).toXdr(), add);

const pool = venuesFor("USDC").find((venue) => venue.kind === "pool" && !venue.closed);
const vault = venuesFor("USDC").find((venue) => venue.kind === "vault");
const asset = contractId(mainnet, usdc);
const native = contractId(mainnet, xlm);

const json = (value) => JSON.parse(JSON.stringify(value));
const callOf = (contract, name, args) => ({ contract_address: contract, function_name: name, args });
const transfer = (token, to, value, from = me) => ({ function: { contract_fn: callOf(token, "transfer", [{ address: from }, { address: to }, { i128: String(value) }]) }, sub_invocations: [] });

function moveXdr(move, { moves = [], contract = move.venue.contract, sent = move, fee, network, credentials = "source_account" } = {}) {
  const { name, args } = callFor(sent);
  const call = callOf(contract, name, json(args));
  const func = xdr.HostFunction.fromJson({ invoke_contract: call });
  const auth = xdr.SorobanAuthorizationEntry.fromJson({ credentials, root_invocation: { function: { contract_fn: call }, sub_invocations: moves } });
  return build([Operation.invokeHostFunction({ func, auth: [auth] })], { fee, network }).toXdr();
}

for (const venue of [pool, vault]) {
  const deposit = { address: me, venue, asset, amount: 1000000000n, direction: "in" };
  const intent = { flow: "earn", move: deposit, maxFee: EARN_MAX_FEE };
  const moves = [transfer(asset, venue.contract, deposit.amount)];
  accepted("a deposit into a " + venue.kind, moveXdr(deposit, { moves }), intent);
  refused("a deposit on testnet", /only signs on Mainnet/, moveXdr(deposit, { moves, network: NETWORKS.testnet.passphrase }), intent, { passphrase: NETWORKS.testnet.passphrase });
  refused("a deposit fee over the cap", /fee is above/, moveXdr(deposit, { moves, fee: String(EARN_MAX_FEE + 1n) }), intent);
  refused("a deposit into another contract", /did not ask for/, moveXdr(deposit, { moves, contract: native }), intent);
  refused("a larger deposit call", /did not ask for/, moveXdr(deposit, { moves, sent: { ...deposit, amount: 2000000000n } }), intent);
  refused("a deposit for someone else", /did not ask for/, moveXdr(deposit, { moves, sent: { ...deposit, address: other } }), intent);
  refused("a larger transfer", /does not match/, moveXdr(deposit, { moves: [transfer(asset, venue.contract, 2000000000n)] }), intent);
  refused("a transfer to someone else", /does not match/, moveXdr(deposit, { moves: [transfer(asset, other, deposit.amount)] }), intent);
  refused("a second transfer", /other than your deposit/, moveXdr(deposit, { moves: [...moves, transfer(asset, other, 1n)] }), intent);
  refused("a buy sent as a deposit", /other than this deposit/, buyXdr(), intent);
  refused("a deposit sent as a buy", /other than this buy/, moveXdr(deposit, { moves }), buy);

  const withdrawal = { ...deposit, direction: "out" };
  const back = { ...intent, move: withdrawal };
  accepted("a withdrawal from a " + venue.kind, moveXdr(withdrawal), back);
  refused("a withdrawal that takes money", /other than your deposit/, moveXdr(withdrawal, { moves }), back);
}

const signer = Keypair.random();
const unsigned = build([swap()], { source: signer.publicKey() });
const hexSignature = (key, transaction) => "0x" + Buffer.from(key.sign(transaction.hash())).toString("hex");
const attach = (signature) => attachSignature({ xdr: unsigned.toXdr(), passphrase, address: signer.publicKey(), signature });
const good = hexSignature(signer, unsigned);

const signed = TransactionBuilder.fromXdr(attach(good), passphrase);
assert.equal(signed.signatures.length, 1, "one signature is attached");
assert.deepEqual(Buffer.from(signed.hash()), Buffer.from(unsigned.hash()), "the transaction stays the same");
assert.ok(signer.verify(unsigned.hash(), signed.signatures[0].signature), "the attached signature is valid");
const mismatched = (name, signature) => assert.throws(() => attach(signature), /signature that does not match/, name);
mismatched("a signature from another key", hexSignature(Keypair.random(), unsigned));
mismatched("a 63-byte signature", good.slice(0, -2));
mismatched("a 65-byte signature", good + "00");
mismatched("a signature without the 0x prefix", good.slice(2));
mismatched("a signature for another transaction", hexSignature(signer, build([swap({ sendAmount: "2" })], { source: signer.publicKey() })));

assert.doesNotThrow(assertSecureRandom);
const realCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");
const withCrypto = (value) => Object.defineProperty(globalThis, "crypto", { configurable: true, value });
for (const broken of [undefined, {}, { getRandomValues: (bytes) => bytes }, { getRandomValues: (bytes) => bytes.fill(7) }]) {
  withCrypto(broken);
  assert.throws(assertSecureRandom, /no secure random source/);
}
Object.defineProperty(globalThis, "crypto", realCrypto);

console.log("Signing rule and random source: all checks passed");
