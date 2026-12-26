import { NETWORKS } from '../app/lib/stellar/networks.ts';
import { contractId } from '../app/lib/stellar/buy.ts';
import { toStroops, fromStroops } from '../app/lib/stellar/amounts.ts';
import { loadPosition, prepareEarnMove } from '../app/lib/stellar/earn.ts';
import { venueFor } from '../app/lib/stellar/venues.ts';
import { SOURCES } from '../app/lib/stellar/catalog.ts';
const network = NETWORKS.public;
const holder = process.argv[2];
const feed = (await (await fetch('https://solara.xfajarr-web3.workers.dev/api/yields')).json()).pools;
const held = (pool) => SOURCES.find((s) => pool.symbol === s.code || pool.symbol === 'EARN' + s.code);
for (const pool of feed) {
  const venue = venueFor(pool); const source = held(pool);
  if (!venue || !source) { if (pool.exposure !== 'multi') console.log('no venue:', pool.project, pool.symbol, pool.poolMeta, '$' + Math.round(pool.tvlUsd)); continue; }
  const asset = contractId(network, source);
  try {
    const { fee } = await prepareEarnMove({ network, address: holder, venue, asset, amount: toStroops('100'), direction: 'in' });
    const position = await loadPosition(network, holder, venue, asset);
    console.log('OK  ', venue.place.padEnd(9), venue.name.padEnd(16), source.code.padEnd(5), 'fee', fromStroops(fee), 'XLM  position', position ? fromStroops(position.assets) : 'none');
  } catch (e) { console.log('FAIL', venue.place.padEnd(9), venue.name.padEnd(16), source.code.padEnd(5), String(e.message).slice(0, 160)); }
}
