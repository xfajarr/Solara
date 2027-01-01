import assert from 'node:assert/strict';
import { findAsset, parse } from './quote.mjs';
import { existsSync } from 'node:fs';
import { StrKey, TransactionBuilder } from '@stellar/stellar-sdk';
import { ASSETS, SHELVES, SOURCES, QUICK_PICKS } from '../app/lib/stellar/catalog.ts';
import { HORIZON, NETWORKS } from '../app/lib/stellar/networks.ts';
import { minReceive, toStroops, fromStroops, parseAmount, priceImpact, trimAmount } from '../app/lib/stellar/amounts.ts';
import { afterRouterFee, batches, bestRoute, pathsUrl, bestRoutes, routerFeeXlm } from '../app/lib/stellar/quotes.ts';
import { buildBuyXdr, explain, isSameTransaction, planBuy, transactionHash } from '../app/lib/stellar/buy.ts';
import { formatTokens, formatPrice, formatPercent } from '../app/lib/format.ts';
import { authProblem } from '../app/lib/stellar/router.ts';
import { plain } from '../app/lib/stellar/soroban.ts';
import { SODAX_ASSET_MANAGER, StockOrderError, checkDeposit, depositProblem } from '../app/lib/stellar/stock.ts';
import { entryOf } from '../app/lib/history.ts';
import { historyUrl, inSource, recentOnly, toCandles, toPoints } from '../app/hooks/usePriceHistory.ts';
import { callFor, earnAuthProblem } from '../app/lib/stellar/earn.ts';
import { TEST_VENUE, venueFor } from '../app/lib/stellar/venues.ts';
import { MAX_WINDOW, MIN_WINDOW, clampView, inView, shiftedToNow, zoomAt } from '../app/lib/chartView.ts';
import { project, sampled } from '../app/lib/estimate.ts';
import { after, calendarLink, isDue, readPlans, settled } from '../app/lib/plans.ts';
import { classify } from '../api/src/lib/chain.ts';
import { LISTED, marketId, summarize } from '../api/src/lib/markets.ts';
import { bondReferences, dollarsPast, peggedReferences, perpReferences, stockReferences, thinned, trend } from '../api/src/lib/references.ts';
import stockOrder from './fixtures/sodax-order.json' with { type: 'json' };

const shelfIds = new Set(SHELVES.map((shelf) => shelf.id));
const seen = new Set();
for (const asset of ASSETS) {
  assert.ok(!seen.has(asset.id), 'duplicate ' + asset.id);
  seen.add(asset.id);
  assert.ok(shelfIds.has(asset.shelf), asset.code + ' has unknown shelf');
  assert.ok(['quote', 'venue', 'issuer'].includes(asset.access), asset.code + ' access');
  if (asset.issuer) assert.match(asset.issuer, /^G[A-Z2-7]{55}$/, asset.code + ' issuer format');
  assert.ok(asset.name && asset.about && asset.domain && asset.want, asset.code + ' copy');
  assert.ok(asset.icon && existsSync(new URL('../public/' + asset.icon, import.meta.url)), asset.code + ' icon file');
}

for (const source of SOURCES) assert.ok(source.icon && existsSync(new URL('../public/' + source.icon, import.meta.url)), source.code + ' icon file');
assert.ok(existsSync(new URL('../public/assets/brand/solara-app-icon.svg', import.meta.url)));
for (const code of QUICK_PICKS) assert.ok(ASSETS.some((asset) => asset.code === code), 'quick pick ' + code);

assert.equal(parseAmount('100'), '100');
assert.equal(parseAmount(' 12,5 '), '12.5');
assert.equal(parseAmount('0'), null);
assert.equal(parseAmount('-4'), null);
assert.equal(parseAmount('1.12345678'), null);
assert.equal(parseAmount('abc'), null);
assert.deepEqual(batches([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
assert.ok(pathsUrl('100', ASSETS.slice(0, 2)).includes('destination_assets=USTRY%3AG'));
assert.ok(pathsUrl('100', ASSETS.slice(0, 1)).includes('source_asset_code=USDC'));
assert.ok(pathsUrl('5', ASSETS.slice(0, 1), SOURCES[1]).includes('source_asset_type=native'));
assert.ok(!pathsUrl('5', ASSETS.slice(0, 1), SOURCES[1]).includes('source_asset_issuer'));
for (const source of SOURCES.filter((item) => item.issuer)) assert.ok(ASSETS.some((asset) => asset.id === source.id) || source.code === 'USDC', source.code + ' source id');
assert.equal(new Set(ASSETS.map((asset) => asset.want)).size, ASSETS.length);

const routes = bestRoutes([
  { destination_asset_type: 'credit_alphanum12', destination_asset_code: 'USTRY', destination_asset_issuer: 'GX', destination_amount: '90.5', path: [] },
  { destination_asset_type: 'credit_alphanum12', destination_asset_code: 'USTRY', destination_asset_issuer: 'GX', destination_amount: '92.1742956', path: [{ asset_type: 'native' }] },
  { destination_asset_type: 'native', destination_amount: '840.1', path: [] },
  { destination_asset_type: 'credit_alphanum4', destination_asset_code: 'BAD', destination_asset_issuer: 'GY', destination_amount: '0.0000000', path: [] }
]);
assert.equal(routes.get('USTRY:GX').raw, '92.1742956');
assert.deepEqual(routes.get('USTRY:GX').hops, ['XLM']);
assert.equal(routes.get('native').out, 840.1);
assert.equal(routes.has('BAD:GY'), false);

assert.equal(priceImpact(100, 90, 1, 1), 0.09999999999999998);
assert.equal(priceImpact(100, 101, 1, 1), 0);
assert.equal(priceImpact(100, 0, 1, 1), null);

assert.equal(formatTokens(92.1742956, 1.085, 'en-US').text, '92.174');
assert.equal(formatTokens(1657.3786221, 0.0603, 'en-US').text, '1,657.4');
assert.equal(formatTokens(0.0020633, 48466, 'en-US').text, '0.002063');
assert.equal(formatTokens(4574396.98, 0.0000219, 'en-US').text, '4.57M');
assert.equal(formatTokens(80097.86, 0.00125, 'en-US').text, '80.1K');
assert.equal(formatTokens(NaN, 1, 'en-US').text, '—');
assert.equal(formatTokens(778.123456, null, 'en-US').text, '778.1');
assert.equal(formatTokens(0.0174312, null, 'en-US').text, '0.01743');
assert.equal(formatTokens(9.21345, null, 'en-US').text, '9.213');
assert.equal(formatPrice(1.0849, 'en-US').text, '$1.085');
assert.equal(formatPrice(48466.119, 'en-US').text, '$48,466.12');
assert.equal(formatPrice(0.0603, 'en-US').text, '$0.0603');
assert.equal(formatPrice(0.00002186, 'en-US').text, '$0.0₄219');
assert.equal(formatPrice(0.00002186, 'en-US').label, '$0.0000219');
assert.equal(formatPrice(undefined, 'en-US').text, '—');
assert.equal(formatPercent(6.59405, 'en-US'), '6.59%');
assert.equal(formatPercent(0.00056, 'en-US'), '<0.01%');
assert.equal(formatPercent(null, 'en-US'), '—');
assert.equal(formatPercent(0, 'en-US'), '0%');
assert.equal(toStroops('92.1742956'), 921742956n);
assert.equal(toStroops('100'), 1000000000n);
assert.equal(fromStroops(5n), '0.0000005');
assert.equal(minReceive('92.1742956', 100), '91.2525526');
assert.equal(minReceive('50', 100), '49.5000000');
assert.equal(trimAmount('0.0020000'), '0.002');
assert.equal(trimAmount('100'), '100');

const me = 'GDJOWEFIOCLEKMUE2AXXQMG7VXRFW7YBLS5WLJ4NPJLGUDKPFNMTIQIV';
const ustry = ASSETS.find((asset) => asset.code === 'USTRY');
const usdc = SOURCES[0];
const xlm = SOURCES[1];
const wallet = (balances, subentries = 1) => ({ account_id: me, sequence: '1000', subentry_count: subentries, num_sponsoring: 0, num_sponsored: 0, balances });
const native = (balance) => ({ asset_type: 'native', balance, selling_liabilities: '0.0000000' });
const line = (asset, balance, extra = {}) => ({ asset_type: 'credit_alphanum4', asset_code: asset.code, asset_issuer: asset.issuer, balance, limit: '922337203685.4775807', selling_liabilities: '0.0000000', is_authorized: true, ...extra });

const firstTime = planBuy({ account: wallet([native('5'), line(usdc, '150')]), source: usdc, target: ustry, amount: '100', quotedOut: '92.1742956' });
assert.deepEqual(firstTime, { needsTrustline: true, destMin: '91.2525526', maxFee: '0.002', problems: [] });
const holding = planBuy({ account: wallet([native('5'), line(usdc, '150'), line(ustry, '3')], 2), source: usdc, target: ustry, amount: '100', quotedOut: '92.1742956' });
assert.equal(holding.needsTrustline, false);
assert.equal(holding.maxFee, '0.001');
assert.match(planBuy({ account: wallet([native('5'), line(usdc, '40')]), source: usdc, target: ustry, amount: '100', quotedOut: '92' }).problems[0], /You have 40 USDC available/);
assert.match(planBuy({ account: wallet([native('1.5'), line(usdc, '150')]), source: usdc, target: ustry, amount: '100', quotedOut: '92' }).problems[0], /0\.5 XLM free/);
assert.match(planBuy({ account: wallet([native('100')], 0), source: xlm, target: ustry, amount: '99', quotedOut: '9' }).problems[0], /You can spend up to 98\.498 XLM/);
assert.deepEqual(planBuy({ account: wallet([native('100')], 0), source: xlm, target: ustry, amount: '98', quotedOut: '9' }).problems, []);
assert.match(planBuy({ account: wallet([native('5'), line(usdc, '150'), line(ustry, '0', { is_authorized: false })], 2), source: usdc, target: ustry, amount: '100', quotedOut: '92' }).problems[0], /has not approved/);
assert.match(planBuy({ account: wallet([native('5'), line(usdc, '150', { selling_liabilities: '120.0000000' })]), source: usdc, target: ustry, amount: '100', quotedOut: '92' }).problems[0], /You have 30 USDC available/);

const order = { network: NETWORKS.public, account: wallet([]), source: usdc, target: ustry, amount: '100', destMin: '91.2525526', path: [{ code: 'XLM', issuer: null }], needsTrustline: true };
const xdr = buildBuyXdr(order);
const decoded = TransactionBuilder.fromXdr(xdr, NETWORKS.public.passphrase);
assert.equal(decoded.source, me);
assert.equal(decoded.sequence, '1001');
assert.equal(decoded.fee, '20000');
assert.equal(decoded.operations.length, 2);
assert.equal(decoded.operations[0].type, 'changeTrust');
assert.equal(decoded.operations[0].line.code, 'USTRY');
assert.equal(decoded.operations[0].line.issuer, ustry.issuer);
const swap = decoded.operations[1];
assert.equal(swap.type, 'pathPaymentStrictSend');
assert.equal(swap.destination, me);
assert.equal(swap.sendAsset.code + ':' + swap.sendAsset.issuer, usdc.code + ':' + usdc.issuer);
assert.equal(swap.sendAmount, '100.0000000');
assert.equal(swap.destAsset.code + ':' + swap.destAsset.issuer, ustry.id);
assert.equal(swap.destMin, '91.2525526');
assert.equal(swap.path.length, 1);
assert.equal(swap.path[0].isNative(), true);
assert.ok(Number(decoded.timeBounds.maxTime) - Math.floor(Date.now() / 1000) <= 181);
assert.ok(Number(decoded.timeBounds.maxTime) > Math.floor(Date.now() / 1000));
assert.match(transactionHash(NETWORKS.public, xdr), /^[0-9a-f]{64}$/);
assert.equal(TransactionBuilder.fromXdr(buildBuyXdr({ ...order, needsTrustline: false }), NETWORKS.public.passphrase).operations.length, 1);
assert.equal(isSameTransaction(NETWORKS.public, xdr, xdr), true);
assert.equal(isSameTransaction(NETWORKS.public, xdr, buildBuyXdr({ ...order, destMin: '1' })), false);
assert.notEqual(transactionHash(NETWORKS.public, xdr), transactionHash(NETWORKS.testnet, xdr));
assert.match(explain(['tx_failed', 'op_under_dest_min']), /price moved/);
assert.match(explain(['tx_failed', 'op_something_new']), /op_something_new/);
const router = NETWORKS.public.router;
const usdcContract = 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75';
const gloContract = 'CB226ZOEYXTBPD3QEGABTJYSKZVBP2PASEISLG3SBMTN5CE4QZUVZ3CE';
const spend = { router, address: me, sell: usdcContract, buy: gloContract, amountIn: 1000000000n };
const trust = (contract, who = me) => ({ function: { contract_fn: { contract_address: contract, function_name: 'trust', args: [{ address: who }] } }, sub_invocations: [] });
const pay = (contract, amount, from = me) => ({ function: { contract_fn: { contract_address: contract, function_name: 'transfer', args: [{ address: from }, { address: router }, { i128: amount }] } }, sub_invocations: [] });
const approval = (transfers, call = {}) => [{ credentials: 'source_account', root_invocation: { function: { contract_fn: { contract_address: router, function_name: 'execute_strategy', args: [{ address: me }, { i128: '1000000000' }, { bytes: '00' }], ...call } }, sub_invocations: transfers } }];
assert.equal(authProblem(approval([pay(usdcContract, '1000000000')]), spend), null);
assert.equal(authProblem(approval([pay(usdcContract, '400000000'), pay(usdcContract, '600000000')]), spend), null);
assert.equal(authProblem(approval([pay(usdcContract, '1000000000'), trust(gloContract)]), spend), null);
assert.match(authProblem(approval([pay(usdcContract, '1'), trust(usdcContract)]), spend), /other than your payment/);
assert.match(authProblem(approval([pay(usdcContract, '1'), trust(gloContract, 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5')]), spend), /other than your payment/);
assert.match(authProblem(approval([{ function: { contract_fn: { contract_address: gloContract, function_name: 'approve', args: [{ address: me }] } }, sub_invocations: [] }]), spend), /other than your payment/);
assert.match(authProblem(approval([pay(usdcContract, '1000000001')]), spend), /more than your order/);
assert.match(authProblem(approval([pay(usdcContract, '600000000'), pay(usdcContract, '600000000')]), spend), /more than your order/);
assert.match(authProblem(approval([pay('CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA', '1')]), spend), /other than your payment/);
assert.match(authProblem(approval([pay(usdcContract, '1', 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5')]), spend), /other than your payment/);
assert.match(authProblem(approval([{ ...pay(usdcContract, '1'), sub_invocations: [pay(usdcContract, '1')] }]), spend), /other than your payment/);
assert.match(authProblem(approval([pay(usdcContract, '1')], { contract_address: usdcContract }), spend), /does not recognise/);
assert.match(authProblem(approval([pay(usdcContract, '1')], { function_name: 'approve' }), spend), /does not recognise/);
assert.match(authProblem(approval([pay(usdcContract, '1')], { args: [{ address: me }, { i128: '5' }] }), spend), /does not match/);
assert.match(authProblem([...approval([]), ...approval([])], spend), /does not recognise/);
assert.match(authProblem([{ ...approval([])[0], credentials: { address: {} } }], spend), /does not recognise/);

const stockOp = TransactionBuilder.fromXdr(stockOrder.xdr, NETWORKS.public.passphrase).operations[0];
const stockCall = plain(stockOp.func).invoke_contract;
const stockAuth = plain(stockOp.auth);
const deposit = { address: stockOrder.address, sell: stockOrder.sell, amountIn: BigInt(stockOrder.amountIn), minOut: BigInt(stockOrder.minOut) };
const placedAt = Number(stockOrder.deadline) - 300;
const stranger = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const authFor = (call, transfers = stockAuth[0].root_invocation.sub_invocations) => [{ credentials: 'source_account', root_invocation: { function: { contract_fn: call }, sub_invocations: transfers } }];
const withData = (change) => {
  const call = structuredClone(stockCall);
  call.args[4].bytes = change(call.args[4].bytes);
  return call;
};
const stockProblem = (call, entries = authFor(call), terms = deposit, now = placedAt) => depositProblem(call, entries, terms, now);
const hexWord = (value) => BigInt(value).toString(16).padStart(64, '0');
const ownKey = Buffer.from(StrKey.decodeEd25519PublicKey(stockOrder.address)).toString('hex');
const otherKey = 'cd'.repeat(32);
const deposited = (amount, to = SODAX_ASSET_MANAGER, token = stockOrder.sell) => ({ function: { contract_fn: { contract_address: token, function_name: 'transfer', args: [{ address: stockOrder.address }, { address: to }, { i128: amount }] } }, sub_invocations: [] });

assert.equal(stockCall.contract_address, SODAX_ASSET_MANAGER);
assert.equal(stockProblem(stockCall, stockAuth), null);
assert.match(stockProblem(stockCall, stockAuth, { ...deposit, address: stranger }), /does not match/);
assert.match(stockProblem(stockCall, stockAuth, { ...deposit, amountIn: deposit.amountIn - 1n }), /does not match/);
assert.match(stockProblem(stockCall, stockAuth, { ...deposit, sell: gloContract }), /does not match/);
assert.match(stockProblem(stockCall, stockAuth, { ...deposit, minOut: deposit.minOut + 1n }), /terms differ/);
assert.equal(stockProblem(stockCall, stockAuth, { ...deposit, minOut: deposit.minOut - 1n }), null);
assert.match(stockProblem(stockCall, stockAuth, deposit, Number(stockOrder.deadline)), /expiry/);
assert.match(stockProblem(stockCall, stockAuth, deposit, Number(stockOrder.deadline) - 901), /expiry/);
assert.match(stockProblem({ ...stockCall, contract_address: usdcContract }), /does not recognise/);
assert.match(stockProblem({ ...stockCall, function_name: 'withdraw' }), /does not recognise/);
assert.match(stockProblem(undefined, stockAuth), /does not recognise/);
assert.match(stockProblem(stockCall, authFor({ ...stockCall, function_name: 'other' })), /approval/);
assert.match(stockProblem(stockCall, [...stockAuth, ...stockAuth]), /approval/);
assert.match(stockProblem(stockCall, [{ ...stockAuth[0], credentials: { address: {} } }]), /approval/);
assert.match(stockProblem(stockCall, authFor(stockCall, [deposited(stockOrder.amountIn), deposited('1')])), /more than you entered/);
assert.match(stockProblem(stockCall, authFor(stockCall, [deposited(stockOrder.amountIn, router)])), /other than your payment/);
assert.match(stockProblem(stockCall, authFor(stockCall, [deposited('1', SODAX_ASSET_MANAGER, gloContract)])), /other than your payment/);
assert.match(stockProblem(stockCall, authFor(stockCall, [{ ...deposited('1'), sub_invocations: [deposited('1')] }])), /other than your payment/);
assert.equal(stockCall.args[4].bytes.split(ownKey).length, 3);
assert.match(stockProblem(withData((data) => data.slice(0, data.lastIndexOf(ownKey)) + otherKey + data.slice(data.lastIndexOf(ownKey) + 64))), /would not deliver/);
assert.match(stockProblem(withData((data) => data.replace(ownKey, otherKey))), /would not deliver/);
assert.match(stockProblem(withData((data) => data.replace('016f02e3', '016f02e4'))), /would not deliver/);
assert.match(stockProblem(withData((data) => data.replace(hexWord(stockOrder.minOut), hexWord(1)))), /terms differ/);
assert.match(stockProblem(withData((data) => data.replace(hexWord(stockOrder.deadline) + hexWord(0), hexWord(stockOrder.deadline) + hexWord(1)))), /terms differ/);
assert.match(stockProblem(withData((data) => data.replace(hexWord(stockOrder.deadline), hexWord(Number(stockOrder.deadline) + 86400)))), /expiry/);
assert.throws(() => checkDeposit(NETWORKS.public, stockOrder.xdr, deposit), (error) => error instanceof StockOrderError && /expiry/.test(error.message));
assert.throws(() => checkDeposit(NETWORKS.public, xdr, deposit), /single payment/);
assert.throws(() => checkDeposit(NETWORKS.public, stockOrder.xdr, { ...deposit, address: stranger }), /single payment/);

const chartUrl = historyUrl(HORIZON, ustry, SOURCES[0], 'hour');
assert.ok(chartUrl.includes('base_asset_code=USTRY') && chartUrl.includes('counter_asset_code=' + SOURCES[0].code) && chartUrl.includes('resolution=3600000'), 'history url');
assert.ok(historyUrl(HORIZON, ustry, { code: 'XLM', issuer: null }, 'day').includes('counter_asset_type=native&resolution=86400000'), 'history url for XLM');
const chartNow = 10 * 3600000;
const chartBuckets = [
  { timestamp: String(9 * 3600000), avg: '1.2', open: '1.1', high: '1.3', low: '1.0', close: '1.2' },
  { timestamp: String(8 * 3600000), avg: '0', open: '0', high: '0', low: '0', close: '0' },
  { timestamp: String(7 * 3600000), avg: '1.1', open: '1.1', high: '1.1', low: '1.1', close: '1.1' }
];
const chartPoints = toPoints(chartBuckets, 'hour', chartNow);
assert.deepEqual(toCandles(chartBuckets), [{ time: 7 * 3600, open: 1.1, high: 1.1, low: 1.1, close: 1.1 }, { time: 9 * 3600, open: 1.1, high: 1.3, low: 1, close: 1.2 }], 'buckets become ascending candles at the bucket start');
assert.deepEqual(chartPoints, [{ time: 8 * 3600, value: 1.1 }, { time: 10 * 3600, value: 1.2 }], 'buckets become ascending points without empty ones');
assert.equal(recentOnly(chartPoints, chartNow).length, 2, 'fresh history is kept');
assert.equal(recentOnly(chartPoints, chartNow + 8 * 86400000).length, 0, 'history older than a week is dropped');
assert.equal(recentOnly([], chartNow).length, 0, 'no history');
const routedOffer = { venue: 'xoxno', out: '101', minOut: '100', via: ['Sushi'], route: '', steps: 12 };
const directRoute = { out: 100, raw: '100', path: [], hops: [] };
assert.equal(routerFeeXlm(12).toFixed(2), '0.84', 'twelve steps cost about 0.84 XLM');
assert.equal(routerFeeXlm(100), 2, 'the fee estimate stops at the hard limit');
assert.equal(bestRoute(directRoute, [routedOffer], (offer) => afterRouterFee(offer, 10, 1)), directRoute, 'a 1% better route that costs 8% in fees loses to the directRoute swap');
assert.equal(bestRoute(directRoute, [routedOffer], (offer) => afterRouterFee(offer, 5000, 1)).offer, routedOffer, 'on a large order the same route wins');
assert.equal(bestRoute(directRoute, [routedOffer], (offer) => afterRouterFee(offer, 5000, null)), directRoute, 'without a price for XLM the directRoute swap is kept');
assert.equal(bestRoute(null, [routedOffer], (offer) => afterRouterFee(offer, 10, 1)).offer, routedOffer, 'with no directRoute swap the route is still offered');
const historyMe = 'GME';
const historyBase = { id: '1', transaction_hash: 'ab', created_at: '2027-01-01T00:00:00Z', transaction: { fee_charged: '100' } };
assert.deepEqual(
  entryOf({ ...historyBase, type: 'path_payment_strict_send', from: historyMe, to: historyMe, source_asset_type: 'native', source_amount: '10', asset_type: 'credit_alphanum4', asset_code: 'USDC', asset_issuer: 'GISS', amount: '1.07' }, historyMe),
  { id: '1', hash: 'ab', at: 1798761600, fee: '0.00001', memo: null, kind: 'swap', paid: { code: 'XLM', issuer: null, amount: '10' }, got: { code: 'USDC', issuer: 'GISS', amount: '1.07' }, other: null },
  'a path payment to yourself is a swap, with the fee in XLM'
);
assert.equal(entryOf({ ...historyBase, type: 'payment', from: 'GOTHER', to: historyMe, asset_type: 'native', amount: '5' }, historyMe).kind, 'received', 'a payment to the wallet is received');
assert.equal(entryOf({ ...historyBase, type: 'payment', from: historyMe, to: 'GOTHER', asset_type: 'native', amount: '5' }, historyMe).other, 'GOTHER', 'a payment from the wallet names who got it');
assert.deepEqual(
  entryOf({ ...historyBase, type: 'invoke_host_function', asset_balance_changes: [{ type: 'transfer', asset_type: 'native', from: historyMe, to: 'CPOOL', amount: '10' }] }, historyMe).paid,
  { code: 'XLM', issuer: null, amount: '10' },
  'a contract call shows what left the wallet'
);
assert.equal(entryOf({ ...historyBase, type: 'account_merge' }, historyMe), null, 'operations that move nothing readable are left out');
assert.deepEqual(
  inSource(
    [{ timestamp: '7200000', avg: '130', open: '120', high: '140', low: '110', close: '130' }, { timestamp: '3600000', avg: '100', open: '100', high: '100', low: '100', close: '100' }],
    [{ timestamp: '7200000', avg: '0.1', open: '0.1', high: '0.1', low: '0.1', close: '0.1' }]
  ),
  [{ timestamp: '7200000', avg: '1300', open: '1200', high: '1400', low: '1100', close: '1300' }],
  'a share price in dollars becomes a price in the pay asset, and hours without a rate are dropped'
);

const earnSaver = 'GDZXXX7HSZTIH4BVQLCYFCBKXENNC7CPRM4SISZBSPRHC3X4HA3QKCKH';
const lendingPool = venueFor({ project: 'blend-pools-v2', poolMeta: 'Fixed v2.1 Pool', symbol: 'USDC' });
const earnVault = venueFor({ project: 'gami-labs', poolMeta: 'Gami earnUSDC', symbol: 'EARNUSDC' });
assert.equal(lendingPool.kind, 'pool');
assert.equal(earnVault.kind, 'vault');
assert.equal(venueFor({ project: 'xoxno-lending', poolMeta: 'Core', symbol: 'USDC' }), null, 'unknown pools get no deposit button');
const earnAsset = 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75';
const earnSupply = { address: earnSaver, venue: lendingPool, asset: earnAsset, amount: 1000000000n, direction: 'in' };
assert.equal(callFor(earnSupply).name, 'submit');
assert.equal(callFor({ ...earnSupply, venue: earnVault }).name, 'deposit');
assert.equal(callFor({ ...earnSupply, venue: earnVault, direction: 'out' }).name, 'redeem');
const earnPays = (to, amount, from = earnSaver, token = earnAsset, name = 'transfer') => ({ function: { contract_fn: { contract_address: token, function_name: name, args: [{ address: from }, { address: to }, { i128: amount }] } }, sub_invocations: [] });
const earnApproval = (contract, name, moves) => [{ credentials: 'source_account', root_invocation: { function: { contract_fn: { contract_address: contract, function_name: name, args: [] } }, sub_invocations: moves } }];
const honestDeposit = earnApproval(lendingPool.contract, 'submit', [earnPays(lendingPool.contract, '1000000000')]);
assert.equal(earnAuthProblem(honestDeposit, earnSupply), null, 'an exact deposit passes');
assert.match(earnAuthProblem(earnApproval(TEST_VENUE.contract, 'submit', [earnPays(lendingPool.contract, '1000000000')]), earnSupply), /contract/, 'another pool');
assert.match(earnAuthProblem(earnApproval(lendingPool.contract, 'flash_loan', [earnPays(lendingPool.contract, '1000000000')]), earnSupply), /contract/, 'another function');
assert.match(earnAuthProblem(earnApproval(lendingPool.contract, 'submit', [earnPays(lendingPool.contract, '1000000001')]), earnSupply), /does not match/, 'a larger amount');
assert.match(earnAuthProblem(earnApproval(lendingPool.contract, 'submit', [earnPays(TEST_VENUE.contract, '1000000000')]), earnSupply), /does not match/, 'another receiver');
assert.match(earnAuthProblem(earnApproval(lendingPool.contract, 'submit', [earnPays(lendingPool.contract, '1000000000', earnSaver, lendingPool.contract)]), earnSupply), /other than your deposit/, 'another token');
assert.match(earnAuthProblem(earnApproval(lendingPool.contract, 'submit', [earnPays(lendingPool.contract, '1000000000', earnSaver, earnAsset, 'approve')]), earnSupply), /other than your deposit/, 'an allowance instead of a transfer');
assert.match(earnAuthProblem(earnApproval(lendingPool.contract, 'submit', [earnPays(lendingPool.contract, '1000000000'), earnPays(lendingPool.contract, '1')]), earnSupply), /other than your deposit/, 'a second transfer');
assert.match(earnAuthProblem(earnApproval(lendingPool.contract, 'submit', []), earnSupply), /other than your deposit/, 'no transfer at all');
assert.match(earnAuthProblem([...honestDeposit, ...honestDeposit], earnSupply), /approval/, 'two approvals');
assert.match(earnAuthProblem([{ ...honestDeposit[0], credentials: { address: {} } }], earnSupply), /approval/, 'a non-wallet approval');
assert.equal(earnAuthProblem(earnApproval(lendingPool.contract, 'submit', []), { ...earnSupply, direction: 'out' }), null, 'a withdrawal moves nothing out of the wallet');
assert.match(earnAuthProblem(honestDeposit, { ...earnSupply, direction: 'out' }), /other than your deposit/, 'a withdrawal that also takes money');
assert.equal(earnAuthProblem(earnApproval(earnVault.contract, 'deposit', [earnPays(earnVault.contract, '1000000000')]), { ...earnSupply, venue: earnVault }), null, 'an exact earnVault deposit passes');

const week = 7 * 86400;
assert.deepEqual(clampView({ window: week, pan: -50 }, 30 * 86400), { window: week, pan: 0 }, 'cannot pan into the future');
assert.deepEqual(clampView({ window: week, pan: 99 * 86400 }, 30 * 86400), { window: week, pan: 23 * 86400 }, 'cannot pan past the oldest data');
assert.equal(clampView({ window: 1, pan: 0 }, 0).window, MIN_WINDOW, 'zoom in stops');
assert.equal(clampView({ window: 1e12, pan: 0 }, 0).window, MAX_WINDOW, 'zoom out stops');
assert.deepEqual(zoomAt({ window: week, pan: 0 }, 0.5, 1), { window: week / 2, pan: 0 }, 'zooming at the right edge keeps the latest price in place');
const zoomedLeft = zoomAt({ window: week, pan: 0 }, 0.5, 0);
assert.equal(zoomedLeft.pan, week / 2, 'zooming at the left edge keeps the left edge in place');
assert.equal(1000 - zoomedLeft.pan - zoomedLeft.window, 1000 - week, 'left edge time unchanged');
const ticks = [{ time: 100 }, { time: 200 }, { time: 300 }, { time: 400 }];
assert.deepEqual(inView(ticks, { window: 150, pan: 100 }, 400), [{ time: 200 }, { time: 300 }], 'only points inside the window');
assert.deepEqual(shiftedToNow(ticks, { window: 100, pan: 100 }, 400), [{ time: 300 }, { time: 400 }], 'the view ends at now, with half a window of margin on the left');

const flat = project(1000, 10, 0, 24);
assert.deepEqual(flat[23], { month: 24, paidIn: 1240, interest: 0 }, 'no rate, no interest');
const oneYear = project(1000, 0, 10, 12)[11];
assert.ok(Math.abs(oneYear.interest - 100) < 1e-6, 'a 10% yearly rate adds 10% after 12 months, got ' + oneYear.interest);
const saving = project(1000, 10, 15, 24)[23];
assert.equal(saving.paidIn, 1240);
assert.ok(saving.interest > 330 && saving.interest < 360, 'two years at 15% with 10 a month, got ' + saving.interest);
assert.equal(sampled(project(1, 1, 5, 60), 24).length, 20, 'five years is drawn as 20 bars');
assert.equal(sampled(project(1, 1, 5, 12), 24).length, 12, 'one year is drawn as 12 bars');
assert.equal(sampled(project(1, 1, 5, 60), 24).at(-1).month, 60, 'the last bar is the last month');

const startOf = (year, month, day) => new Date(year, month - 1, day, 12).getTime();
const dayOf = (time) => { const date = new Date(time); return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-'); };
assert.equal(dayOf(after(startOf(2026, 12, 29), 'week')), '2027-1-5', 'a weekly buy comes back seven days later');
assert.equal(dayOf(after(startOf(2026, 12, 29), 'month')), '2027-1-29', 'a monthly buy comes back on the same day next month');
assert.equal(dayOf(after(startOf(2027, 1, 31), 'month')), '2027-2-28', 'a monthly buy on the 31st lands on the last day of a shorter month');
const repeat = { id: 'p1', network: 'public', asset: 'USDY:G', source: 'USDC:G', amount: '10', every: 'week', next: startOf(2026, 12, 29) };
assert.equal(isDue(repeat, startOf(2026, 12, 28)), false, 'a plan is not due before its day');
assert.equal(isDue(repeat, startOf(2026, 12, 30)), true, 'a plan is due after its day');
assert.equal(dayOf(settled(repeat, startOf(2026, 12, 30)).next), '2027-1-6', 'a paid plan counts from the day it was paid');
assert.deepEqual(readPlans('not json'), [], 'unreadable saved plans are ignored');
assert.deepEqual(readPlans(JSON.stringify([repeat, { id: 1 }, null])), [repeat], 'only well-formed saved plans are kept');
const calendar = decodeURIComponent(calendarLink(repeat, 'Buy 10 USDC of USDY', 'https://example.org/app'));
assert.match(calendar, /DTSTART:20261229T090000/, 'the calendar reminder starts on the due day');
assert.match(calendar, /RRULE:FREQ=WEEKLY/, 'the calendar reminder repeats weekly');

const person = 'GAAHDKVVYWJIAT7XDX4PJCV23HQJVGCOIZSDZ44DRVT3VOILGBFWJRLK';
const usdcIssuer = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
const invoke = (changes) => [{ type: 'invoke_host_function', asset_balance_changes: changes }];
const moved = (from, to, amount, asset = { asset_type: 'native' }) => ({ type: 'transfer', from, to, amount, ...asset });
const usdcAsset = { asset_type: 'credit_alphanum4', asset_code: 'USDC', asset_issuer: usdcIssuer };
assert.deepEqual(classify(person, invoke([moved(person, TEST_VENUE.contract, '100.0000000')])), { kind: 'deposit', venue: 'Blend, Testnet pool', paid: { code: 'XLM', issuer: null, amount: '100' }, got: null }, 'a pool deposit, as Horizon reported the testnet one');
assert.deepEqual(classify(person, invoke([moved(TEST_VENUE.contract, person, '100.0000287')])), { kind: 'withdraw', venue: 'Blend, Testnet pool', paid: null, got: { code: 'XLM', issuer: null, amount: '100.0000287' } }, 'a pool withdrawal');
assert.deepEqual(classify(person, invoke([moved(person, SODAX_ASSET_MANAGER, '25.0000000', usdcAsset)])), { kind: 'buy', venue: 'SODAX', paid: { code: 'USDC', issuer: usdcIssuer, amount: '25' }, got: null }, 'a stock order');
assert.deepEqual(
  classify(person, invoke([moved(person, lendingPool.contract, '60.0000000', usdcAsset), moved(person, lendingPool.contract, '40.0000000', usdcAsset)])).paid,
  { code: 'USDC', issuer: usdcIssuer, amount: '100' },
  'split transfers are added up'
);
const routed = classify(person, invoke([moved(person, 'CROUTERPOOL', '10.0000000', usdcAsset), moved('CROUTERPOOL', person, '99.5000000')]));
assert.deepEqual(routed, { kind: 'buy', venue: 'Router', paid: { code: 'USDC', issuer: usdcIssuer, amount: '10' }, got: { code: 'XLM', issuer: null, amount: '99.5' } }, 'a routed swap');
const classic = classify(person, [
  { type: 'change_trust' },
  { type: 'path_payment_strict_send', from: person, to: person, source_asset_type: 'credit_alphanum4', source_asset_code: 'USDC', source_asset_issuer: usdcIssuer, source_amount: '100.0000000', asset_type: 'credit_alphanum12', asset_code: 'USTRY', asset_issuer: ustry.issuer, amount: '92.1557732' }
]);
assert.deepEqual(classic, { kind: 'buy', venue: 'Stellar DEX', paid: { code: 'USDC', issuer: usdcIssuer, amount: '100' }, got: { code: 'USTRY', issuer: ustry.issuer, amount: '92.1557732' } }, 'a classic buy after adding a trustline');
assert.equal(classify(person, [{ type: 'payment', from: person, to: usdcIssuer, amount: '5', asset_type: 'native' }]), null, 'a plain payment is not a Solara action');
assert.equal(classify(person, [{ type: 'path_payment_strict_send', from: person, to: usdcIssuer, source_amount: '5', amount: '5' }]), null, 'a path payment to someone else is not a buy');
assert.equal(classify(person, invoke([moved(usdcIssuer, TEST_VENUE.contract, '100.0000000')])), null, 'someone else\'s deposit does not count for this wallet');
assert.equal(classify(person, invoke([moved(person, 'CUNKNOWNCONTRACT', '100.0000000')])), null, 'money sent to an unknown contract is not a deposit');
assert.equal(classify(person, invoke([])), null, 'a contract call that moves nothing');

const marketNow = 100 * 86400;
const dayBucket = (daysAgo, avg, volume) => ({ timestamp: String((marketNow - daysAgo * 86400) * 1000), avg: String(avg), counter_volume: String(volume) });
const heldBy = { accounts: { authorized: 1214 }, balances: { authorized: '1000.0000000' }, liquidity_pools_amount: '100.0000000', contracts_amount: '400.0000000', claimable_balances_amount: '0.5000000' };
const bondMarket = summarize(ustry, [dayBucket(0, 1.1, 50), dayBucket(3, 1.05, 20), dayBucket(7, 1, 30)], heldBy, marketNow);
assert.equal(bondMarket.id, 'USTRY:' + ustry.issuer);
assert.equal(bondMarket.price, 1.1);
assert.ok(Math.abs(bondMarket.change7d - 0.1) < 1e-9, 'change over the week');
assert.equal(bondMarket.volume7d, 100, 'volume in dollars over the week');
assert.equal(bondMarket.supply, 1500.5, 'supply counts tokens in wallets, pools, contracts and claimable balances');
assert.equal(bondMarket.holders, 1214);
assert.deepEqual(bondMarket.spark, [1, 1.05, 1.1], 'oldest price first');
const staleMarket = summarize(ustry, [dayBucket(30, 150, 9)], heldBy, marketNow);
assert.deepEqual([staleMarket.price, staleMarket.source, staleMarket.change7d, staleMarket.spark.length, staleMarket.volume7d], [null, null, null, 0, 0], 'a month-old trade is not a price');
assert.equal(staleMarket.supply, 1500.5, 'supply is kept so a price from another source can size the asset');
assert.equal(bondMarket.source, 'exchange');
assert.equal(staleMarket.tradedAt, marketNow - 30 * 86400);
const dollarMarket = summarize(SOURCES[0], [], heldBy, marketNow);
assert.deepEqual([dollarMarket.price, dollarMarket.change7d], [1, 0], 'the dollar the others are priced in');
assert.equal(summarize({ code: 'XLM', issuer: null }, [dayBucket(1, 0.11, 5)], null, marketNow).supply, null, 'no supply figure for XLM');
assert.equal(marketId({ code: 'XLM', issuer: null }), 'XLM');
assert.equal(new Set(LISTED.map(marketId)).size, LISTED.length, 'no asset is listed twice');
assert.ok(LISTED.length >= ASSETS.length && LISTED.length <= ASSETS.length + SOURCES.length, 'catalogue plus the payment assets');

const idOf = (code) => marketId(ASSETS.find((asset) => asset.code === code));
assert.deepEqual(thinned([1, 2, 3], 8), [1, 2, 3], 'short series are kept');
assert.deepEqual(thinned(Array.from({ length: 168 }, (unused, hour) => hour), 8), [0, 24, 48, 72, 95, 119, 143, 167], 'a week of hours becomes eight points that end on the latest');
const nvidia = stockReferences([{ id: 'nvidia-robinhood-tokenized-stock', current_price: 141.6, price_change_percentage_7d_in_currency: 0.54, sparkline_in_7d: { price: [140, 141, 141.6] } }, { id: 'apple-robinhood-tokenized-stock', current_price: null, price_change_percentage_7d_in_currency: null }]);
assert.deepEqual(nvidia, [{ id: idOf('NVDA'), price: 141.6, source: 'coingecko', change7d: 0.0054, spark: [140, 141, 141.6] }], 'a stock with no quote gets no price');
const fx = new Map([['EUR', 1.07], ['GBP', 1.28]]);
const eurob = bondReferences([{ symbol: 'EUROB', bondCurrency: 'EUR', tokenPriceDecimal: '1.035511' }, { symbol: 'KTB', bondCurrency: 'KRW', tokenPriceDecimal: '1.02' }, { symbol: 'USTRY', bondCurrency: 'USD', tokenPriceDecimal: '1.0849' }, { symbol: 'MEX', bondCurrency: 'MXN', tokenPriceDecimal: '1' }], fx);
assert.deepEqual(eurob.map((bond) => bond.id), [idOf('EUROB'), idOf('USTRY')], 'a bond without a rate, or one Solara does not list, gets no price');
assert.ok(Math.abs(eurob[0].price - 1.035511 * 1.07) < 1e-9 && eurob[0].source === 'issuer', 'local value times the dollar rate');
assert.equal(eurob[1].price, 1.0849, 'a dollar bond needs no rate');
const pegs = peggedReferences(fx);
assert.deepEqual(pegs.find((peg) => peg.id === idOf('BENJI')), { id: idOf('BENJI'), price: 1, source: 'issuer', change7d: 0, spark: [1, 1] }, 'one fund share is one dollar, and its week is flat');
assert.deepEqual([pegs.find((peg) => peg.id === idOf('GBPZ')).price, pegs.find((peg) => peg.id === idOf('GBPZ')).source], [1.28, 'reflector'], 'a pound token takes the pound rate');
const marks = perpReferences([{ name: 'xyz:NVDA', markPx: '141.59' }, { name: 'xyz:SP500', markPx: '7401.9' }], ['NVDA', 'SPY']);
assert.deepEqual(marks, [{ id: idOf('NVDA'), price: 141.59, source: 'tradexyz', change7d: null, spark: [] }], 'an index is not taken as the price of a fund');
assert.equal(pegs.find((peg) => peg.id === idOf('ZARZ')), undefined, 'no rate, no price');
assert.deepEqual(trend(undefined, 5), { spark: [], change7d: null }, 'no history, no trend');
assert.deepEqual(trend([4, 0, 4.5], 5), { spark: [4, 4.5, 5], change7d: 0.25 }, 'a trend ends on the latest price and skips empty readings');
const past = dollarsPast({ '2026-12-22': { EUR: 0.8, GBP: 0.5 }, '2026-12-21': { EUR: 1 } });
assert.deepEqual([past.get('EUR'), past.get('GBP')], [[1, 1.25], [2]], 'daily rates become dollars per unit, oldest first');
const pound = peggedReferences(fx, new Map([['GBP', [1.25, 1.26]]])).find((peg) => peg.id === idOf('GBPZ'));
assert.deepEqual(pound.spark, [1.25, 1.26, 1.28], 'a pound token draws the pound over the week');
const euroBond = bondReferences([{ symbol: 'EUROB', bondCurrency: 'EUR', tokenPriceDecimal: '2' }], fx, new Map([['EUR', [1, 1.05]]]))[0];
assert.deepEqual(euroBond.spark, [2, 2.1, 2.14], 'a bond draws its currency over the week at today\'s local value');
const traded = perpReferences([{ name: 'xyz:NVDA', markPx: '150' }], ['NVDA'], new Map([['NVDA', [120, 135]]]))[0];
assert.deepEqual([traded.spark, traded.change7d], [[120, 135, 150], 0.25], 'a stock draws its closes on trade.xyz');

{
  const { firstUsable, unusable } = await import('../app/lib/stellar/upstream.ts');
  const answer = (status) => new Response('{}', { status });
  const asked = [];
  const ask = (plan) => (base) => {
    asked.push(base);
    const next = plan[base];
    return next === 'down' ? Promise.reject(new Error('down')) : Promise.resolve(answer(next));
  };
  const tried = async (bases, plan) => {
    asked.length = 0;
    const response = await firstUsable(bases, ask(plan));
    return asked.join(' ') + ' -> ' + response.status;
  };
  assert.equal(await tried(['https://own/', 'https://open'], { 'https://own': 200, 'https://open': 200 }), 'https://own -> 200', 'the first address answers');
  assert.equal(await tried(['https://own', 'https://open'], { 'https://own': 429, 'https://open': 200 }), 'https://own https://open -> 200', 'a busy address falls back');
  assert.equal(await tried(['https://own', 'https://open'], { 'https://own': 503, 'https://open': 200 }), 'https://own https://open -> 200', 'a broken address falls back');
  assert.equal(await tried(['https://own', 'https://open'], { 'https://own': 'down', 'https://open': 200 }), 'https://own https://open -> 200', 'an unreachable address falls back');
  assert.equal(await tried(['https://own', 'https://open'], { 'https://own': 404, 'https://open': 200 }), 'https://own -> 404', 'not found is an answer, not a failure');
  assert.equal(await tried([undefined, 'https://open'], { 'https://open': 500 }), 'https://open -> 500', 'without an own address the open one is used');
  assert.ok(unusable(answer(500)) && unusable(answer(429)) && !unusable(answer(400)) && !unusable(answer(404)));
}

assert.deepEqual(parse(['US bonds with 100 USDC']), { json: false, account: null, asset: 'US bonds', amount: '100', source: 'USDC' });
assert.deepEqual(parse(['I', 'want', 'gold', '50', 'xlm', '--json']), { json: true, account: null, asset: 'gold', amount: '50', source: 'XLM' });
assert.deepEqual(parse(['nvidia']), { json: false, account: null, asset: 'nvidia', amount: '100', source: 'USDC' });
assert.equal(findAsset('US bonds').code, 'USTRY');
assert.equal(findAsset('ustry').code, 'USTRY');
assert.equal(findAsset('nvidia').code, 'NVDA');
assert.equal(findAsset('unicorns'), null);

console.log('offline checks passed for', ASSETS.length, 'assets');

if (process.argv.includes('--live')) {
  const json = async (url) => (await fetch(url, { signal: AbortSignal.timeout(20000) })).json();
  const tomls = new Map();
  let failures = 0;
  for (const asset of ASSETS.filter((item) => item.issuer)) {
    const problems = [];
    const account = await json(HORIZON + '/accounts/' + asset.issuer);
    if (account.home_domain !== asset.domain) problems.push('home_domain is ' + account.home_domain);
    const listing = await json(HORIZON + '/assets?asset_code=' + asset.code + '&asset_issuer=' + asset.issuer);
    const record = listing._embedded?.records?.[0];
    if (!record) problems.push('asset not found on Horizon');
    else if (record.flags.auth_required !== (asset.access === 'issuer')) problems.push('auth_required is ' + record.flags.auth_required);
    if (!tomls.has(asset.domain)) {
      tomls.set(asset.domain, await fetch('https://' + asset.domain + '/.well-known/stellar.toml', { signal: AbortSignal.timeout(20000) }).then((response) => response.text()).catch(() => ''));
    }
    const toml = tomls.get(asset.domain);
    const block = toml.split('[[CURRENCIES]]').find((part) => new RegExp('code\\s*=\\s*"' + asset.code + '"').test(part) && part.includes(asset.issuer));
    if (toml && !block) problems.push('issuer toml does not list it');
    const tomlName = toml ? block?.match(/name\s*=\s*"([^"]*)"/)?.[1] || '' : '(file unreachable from this machine)';
    if (problems.length) failures += 1;
    console.log((problems.length ? 'FAIL ' : toml ? 'ok   ' : 'warn ') + asset.code.padEnd(8) + asset.name.padEnd(44) + '| toml: ' + tomlName + (problems.length ? ' | ' + problems.join('; ') : ''));
  }
  if (failures) {
    console.error(failures + ' catalogue entries failed live verification');
    process.exit(1);
  }
  console.log('live checks passed');
}
