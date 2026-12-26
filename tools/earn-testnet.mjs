import assert from 'node:assert/strict';
import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk';
import { NETWORKS } from '../app/lib/stellar/networks.ts';
import { contractId, fundTestAccount, loadAccount } from '../app/lib/stellar/buy.ts';
import { fromStroops, toStroops } from '../app/lib/stellar/amounts.ts';
import { loadPosition, prepareEarnMove, sendEarnMove } from '../app/lib/stellar/earn.ts';
import { TEST_VENUE } from '../app/lib/stellar/venues.ts';

const network = NETWORKS.testnet;
const saver = Keypair.random();
const address = saver.publicKey();
const asset = contractId(network, { code: 'XLM', issuer: null });
const amount = toStroops('100');

const xlm = async () => Number((await loadAccount(network, address)).balances.find((line) => line.asset_type === 'native').balance);
const move = async (direction, value) => {
  const built = await prepareEarnMove({ network, address, venue: TEST_VENUE, asset, amount: value, direction });
  const tx = TransactionBuilder.fromXdr(built.xdr, network.passphrase);
  tx.sign(saver);
  const outcome = await sendEarnMove(network, tx.toXdr());
  assert.equal(outcome.status, 'success', direction + ' ' + JSON.stringify(outcome));
  return outcome.hash;
};

assert.equal(await fundTestAccount(network, address), 'funded', 'friendbot');
const before = await xlm();
assert.equal(await loadPosition(network, address, TEST_VENUE, asset), null, 'no position before the deposit');

console.log('deposit', await move('in', amount));
const position = await loadPosition(network, address, TEST_VENUE, asset);
assert.ok(position, 'position after the deposit');
assert.ok(position.assets <= amount && position.assets >= amount - 10n, 'position is the deposit, got ' + fromStroops(position.assets));
const during = await xlm();
assert.ok(before - during > 100 && before - during < 101, 'wallet paid 100 XLM plus fees, paid ' + (before - during));

console.log('withdraw', await move('out', position.exit));
assert.equal(await loadPosition(network, address, TEST_VENUE, asset), null, 'no position after the withdrawal');
const after = await xlm();
assert.ok(after - during > 99.9 && before - after < 1, 'wallet got its XLM back, net cost ' + (before - after));

console.log('earn testnet check passed: deposited', fromStroops(amount), 'XLM, read', fromStroops(position.assets), ', withdrew all, net cost', (before - after).toFixed(4), 'XLM');
