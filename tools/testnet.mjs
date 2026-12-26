import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Account, Asset, Keypair, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import { NETWORKS } from '../app/lib/stellar/networks.ts';
import { toStroops } from '../app/lib/stellar/amounts.ts';
import { quoteOne } from '../app/lib/stellar/quotes.ts';
import {
  buildBuyXdr, explain, fundTestAccount, isSameTransaction, loadAccount, planBuy, receivedAmount, submit
} from '../app/lib/stellar/buy.ts';

const network = NETWORKS.testnet;
const KEYS_FILE = new URL('../.testnet-keys.json', import.meta.url);
const TOKEN_FILE = new URL('../app/lib/stellar/testnet.json', import.meta.url);
const CODE = 'SOLARA';
const XLM = { id: 'native', code: 'XLM', issuer: null };

async function send(signer, operations) {
  const account = await loadAccount(network, signer.publicKey());
  const builder = new TransactionBuilder(new Account(account.account_id, account.sequence), { fee: '10000', networkPassphrase: network.passphrase });
  for (const operation of operations) builder.addOperation(operation);
  const transaction = builder.setTimeout(120).build();
  transaction.sign(signer);
  const result = await submit(network, transaction.toXdr());
  assert.equal(result.status, 'success', 'setup transaction failed: ' + JSON.stringify(result));
  return result.hash;
}

async function fresh(label) {
  const keypair = Keypair.random();
  assert.equal(await fundTestAccount(network, keypair.publicKey()), 'funded', 'friendbot could not fund ' + label);
  return keypair;
}

function sign(xdr, keypair) {
  const transaction = TransactionBuilder.fromXdr(xdr, network.passphrase);
  transaction.sign(keypair);
  return transaction.toXdr();
}

let keys = existsSync(KEYS_FILE) ? JSON.parse(readFileSync(KEYS_FILE, 'utf8')) : null;
if (keys && !(await loadAccount(network, Keypair.fromSecret(keys.issuer).publicKey()))) keys = null;

if (!keys) {
  console.log('Creating the test token and its market on testnet…');
  const issuer = await fresh('issuer');
  const maker = await fresh('market maker');
  const token = new Asset(CODE, issuer.publicKey());
  await send(maker, [Operation.changeTrust({ asset: token })]);
  await send(issuer, [Operation.payment({ destination: maker.publicKey(), asset: token, amount: '1000000' })]);
  await send(maker, [
    Operation.manageSellOffer({ selling: token, buying: Asset.native(), amount: '200000', price: '0.5' }),
    Operation.manageSellOffer({ selling: token, buying: Asset.native(), amount: '200000', price: '0.55' }),
    Operation.manageSellOffer({ selling: token, buying: Asset.native(), amount: '200000', price: '0.7' })
  ]);
  keys = { issuer: issuer.secret(), maker: maker.secret() };
  writeFileSync(KEYS_FILE, JSON.stringify(keys, null, 2) + '\n');
}

const issuerId = Keypair.fromSecret(keys.issuer).publicKey();
writeFileSync(TOKEN_FILE, JSON.stringify({ code: CODE, issuer: issuerId }, null, 2) + '\n');
const target = { id: CODE + ':' + issuerId, code: CODE, issuer: issuerId, access: 'quote' };
console.log('Test token:', target.id);

const buyer = await fresh('buyer');
console.log('Buyer:', buyer.publicKey());

async function buy(amount, tamper) {
  const account = await loadAccount(network, buyer.publicKey());
  const quote = await quoteOne(network, XLM, target, amount);
  assert.ok(quote, 'no route for ' + amount + ' XLM');
  const plan = planBuy({ account, source: XLM, target, amount, quotedOut: quote.raw });
  assert.deepEqual(plan.problems, []);
  const destMin = tamper ? tamper(quote.raw) : plan.destMin;
  const built = buildBuyXdr({ network, account, source: XLM, target, amount, destMin, path: quote.path, needsTrustline: plan.needsTrustline });
  const signed = sign(built, buyer);
  assert.ok(isSameTransaction(network, built, signed));
  return { plan, quote, destMin, result: await submit(network, signed) };
}

const first = await buy('25');
assert.equal(first.plan.needsTrustline, true);
assert.equal(first.result.status, 'success');
assert.match(first.result.hash, /^[0-9a-f]{64}$/);
const firstGot = await receivedAmount(network, first.result.hash);
assert.ok(toStroops(firstGot) >= toStroops(first.destMin), 'received less than the minimum');
console.log('1. First buy, adds the asset: paid 25 XLM, quoted', first.quote.raw, 'minimum', first.destMin, 'received', firstGot);
console.log('  ', network.explorer + '/tx/' + first.result.hash);

const second = await buy('10');
assert.equal(second.plan.needsTrustline, false);
assert.equal(second.result.status, 'success');
const secondGot = await receivedAmount(network, second.result.hash);
console.log('2. Second buy, asset already held: paid 10 XLM, received', secondGot);

const held = (await loadAccount(network, buyer.publicKey())).balances.find((line) => line.asset_code === CODE).balance;
assert.equal(toStroops(held), toStroops(firstGot) + toStroops(secondGot));
console.log('3. Wallet balance matches both receipts:', held, CODE);

const refused = await buy('10', (quoted) => String(Number(quoted) * 2));
assert.equal(refused.result.status, 'failed');
assert.ok(refused.result.codes.includes('op_under_dest_min'), JSON.stringify(refused.result.codes));
console.log('4. Order with an unreachable minimum is rejected:', explain(refused.result.codes));

const after = (await loadAccount(network, buyer.publicKey())).balances.find((line) => line.asset_code === CODE).balance;
assert.equal(after, held);
console.log('5. Rejected order changed nothing:', after, CODE);

const poor = planBuy({ account: await loadAccount(network, buyer.publicKey()), source: XLM, target, amount: '999999', quotedOut: '1' });
assert.equal(poor.problems.length, 1);
console.log('6. Over-spend is caught before signing:', poor.problems[0]);
console.log('testnet checks passed');
