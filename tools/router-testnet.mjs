import assert from 'node:assert/strict';
import { Asset, Keypair, TransactionBuilder } from '@stellar/stellar-sdk';
import { NETWORKS } from '../app/lib/stellar/networks.ts';
import { toStroops } from '../app/lib/stellar/amounts.ts';
import { fundTestAccount, isSameTransaction, loadAccount } from '../app/lib/stellar/buy.ts';
import { prepareRouterSwap, sendRouterSwap } from '../app/lib/stellar/router.ts';

const network = NETWORKS.testnet;
const QUOTES = 'https://testnet-stellar-swap.xoxno.com/api/v1/quote';
const USDC = { code: 'USDC', issuer: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5' };
const AMOUNT = '10';

const contract = (ref) => (ref.issuer ? new Asset(ref.code, ref.issuer) : Asset.native()).contractId(network.passphrase);
const sign = (xdr, keys) => {
  const transaction = TransactionBuilder.fromXdr(xdr, network.passphrase);
  transaction.sign(keys);
  return transaction.toXdr();
};

const buyer = Keypair.random();
assert.equal(await fundTestAccount(network, buyer.publicKey()), 'funded', 'friendbot');
console.log('Buyer:', buyer.publicKey());

assert.ok(!(await loadAccount(network, buyer.publicKey())).balances.some((line) => line.asset_code === 'USDC'));
console.log('1. The wallet does not hold USDC yet');

const sell = contract({ code: 'XLM', issuer: null });
const query = new URLSearchParams({ from: sell, to: contract(USDC), amount_in: toStroops(AMOUNT).toString(), slippage: '0.01', platform: 'aggregator' });
const quote = await (await fetch(QUOTES + '?' + query)).json();
assert.ok(quote.routeXdr, 'no route: ' + JSON.stringify(quote).slice(0, 200));
console.log('2. Route:', quote.hops.map((hop) => hop.dex).join(' > '), '| expected', quote.amountOutShort, 'USDC, minimum', quote.amountOutMinShort);

const order = { network, address: buyer.publicKey(), sell, buy: contract(USDC), amountIn: toStroops(AMOUNT), route: quote.routeXdr, minOut: BigInt(quote.amountOutMin) };
await assert.rejects(prepareRouterSwap({ ...order, minOut: order.minOut * 2n }), /minimum/);
await assert.rejects(prepareRouterSwap({ ...order, amountIn: order.amountIn / 2n }));
console.log('3. A doubled minimum and a changed amount were both refused');

const prepared = await prepareRouterSwap(order);
const signed = sign(prepared.xdr, buyer);
assert.ok(isSameTransaction(network, prepared.xdr, signed));
const { outcome, received } = await sendRouterSwap(network, signed);
assert.equal(outcome.status, 'success');
assert.ok(toStroops(received) >= order.minOut);
console.log('4. One signature: added USDC to the wallet and paid', AMOUNT, 'XLM for', received, 'USDC');
console.log('   ' + network.explorer + '/tx/' + outcome.hash);

const usdc = (await loadAccount(network, buyer.publicKey())).balances.find((line) => line.asset_code === 'USDC');
assert.equal(toStroops(usdc.balance), toStroops(received));
console.log('router swap on testnet passed');
