import { pathToFileURL } from 'node:url';
import { ASSETS, QUICK_PICKS, SOURCES } from '../app/lib/stellar/catalog.ts';
import { NETWORKS } from '../app/lib/stellar/networks.ts';
import { afterRouterFee, bestRoute, quoteOne } from '../app/lib/stellar/quotes.ts';
import { buildBuyXdr, contractId, loadAccount, planBuy, SLIPPAGE_BPS } from '../app/lib/stellar/buy.ts';
import { minReceive, parseAmount } from '../app/lib/stellar/amounts.ts';

const APP = process.env.SOLARA_APP || 'https://solara.xfajarr-web3.workers.dev';
const network = NETWORKS.public;
const XLM = { code: 'XLM', issuer: null };
const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function parse(words) {
  const flags = { json: false, account: null };
  const rest = [];
  for (let index = 0; index < words.length; index++) {
    if (words[index] === '--json') flags.json = true;
    else if (words[index] === '--for') flags.account = words[++index] || null;
    else rest.push(words[index]);
  }
  const sentence = rest.join(' ').replace(/^i want\s+/i, '').trim();
  const match = sentence.match(/^(.*?)(?:\s+with)?\s+([\d.,]+)\s+([a-z]+)$/i);
  return match
    ? { ...flags, asset: match[1].trim(), amount: match[2].replace(/,/g, ''), source: match[3].toUpperCase() }
    : { ...flags, asset: sentence, amount: '100', source: 'USDC' };
}

export function findAsset(query) {
  const wanted = plain(query);
  const ranked = [...ASSETS].sort((a, b) => (QUICK_PICKS.indexOf(b.code) >= 0) - (QUICK_PICKS.indexOf(a.code) >= 0));
  return ranked.find((asset) => plain(asset.code) === wanted)
    || ranked.find((asset) => plain(asset.want) === wanted || plain(asset.name) === wanted)
    || ranked.find((asset) => plain(asset.want).includes(wanted) || plain(asset.name).includes(wanted))
    || null;
}

async function twice(work) {
  try {
    return await work();
  } catch (error) {
    try {
      return await work();
    } catch (again) {
      return null;
    }
  }
}

const json = (url, options) => twice(async () => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
  return response.ok ? response.json() : null;
});

const venueName = (route) => !route.offer ? 'Stellar DEX' + (route.hops.length ? ', through ' + route.hops.join(' and ') : ', direct')
  : route.offer.venue === 'xoxno' ? 'XOXNO router, through ' + route.offer.via.join(' and ')
  : 'SODAX';

async function main() {
  const ask = parse(process.argv.slice(2));
  const target = findAsset(ask.asset);
  const source = SOURCES.find((item) => item.code === ask.source);
  const amount = parseAmount(ask.amount);
  if (!target || !source || !amount) {
    console.error('Say what you want, for example: pnpm quote "US bonds with 100 USDC"');
    console.error('Pay with: ' + SOURCES.map((item) => item.code).join(', '));
    console.error('Assets: ' + ASSETS.map((asset) => asset.want).join(', '));
    process.exit(1);
  }

  const leg = (ref) => ({ code: ref.code, issuer: ref.issuer, contract: contractId(network, ref) });
  const [classic, offered, bonds, lumen] = await Promise.all([
    target.access === 'quote' ? twice(() => quoteOne(network, source, target, amount)) : null,
    json(APP + '/api/offers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ network: network.id, sell: leg(source), buy: leg(target), amount }) }),
    json(APP + '/api/bonds'),
    source.issuer ? twice(() => quoteOne(network, XLM, { ...source, id: source.code + ':' + source.issuer }, '10')) : null
  ]);
  const offers = offered?.offers || [];
  const xlmInSource = !source.issuer ? 1 : lumen ? lumen.out / 10 : null;
  const route = bestRoute(classic, offers, (offer) => afterRouterFee(offer, Number(amount), xlmInSource));
  if (!route) {
    console.error('No seller for ' + target.want + ' at ' + amount + ' ' + source.code + ' right now.');
    process.exit(2);
  }

  const compared = [
    ...(classic ? [{ place: 'Stellar DEX', out: classic.out, used: route === classic }] : []),
    ...offers.map((offer) => ({
      place: offer.venue === 'xoxno' ? 'XOXNO router' : offer.venue === 'sodax' ? 'SODAX' : 'Stellar Broker (shown only)',
      out: Number(offer.out),
      used: route.offer === offer
    }))
  ].sort((a, b) => b.out - a.out);
  const issuer = bonds?.prices?.[target.code];
  const paid = source.dollar ? Number(amount) / route.out : null;
  const answer = {
    network: 'Stellar mainnet',
    sentence: 'I want ' + target.want + ' with ' + amount + ' ' + source.code,
    asset: { code: target.code, issuer: target.issuer, domain: target.domain },
    get: route.out,
    leastAccepted: Number(route.offer ? route.offer.minOut : minReceive(route.raw, SLIPPAGE_BPS)),
    venue: venueName(route),
    compared,
    pricePaid: paid,
    issuerValue: issuer && issuer.currency === 'USD' ? issuer.price : null,
    aboveIssuerValue: issuer && issuer.currency === 'USD' && paid ? paid / issuer.price - 1 : null,
    unsignedTransaction: null
  };

  if (ask.account && !route.offer) {
    const account = await loadAccount(network, ask.account);
    if (!account) {
      console.error('That account does not exist on mainnet.');
      process.exit(3);
    }
    const plan = planBuy({ account, source, target, amount, quotedOut: route.raw });
    answer.problems = plan.problems;
    answer.unsignedTransaction = buildBuyXdr({ network, account, source, target, amount, destMin: plan.destMin, path: route.path, needsTrustline: plan.needsTrustline });
  }

  if (ask.json) return console.log(JSON.stringify(answer, null, 2));
  const line = (label, value) => console.log((label + ':').padEnd(22) + value);
  console.log(answer.sentence + '  (' + answer.network + ', live)\n');
  line('You would get about', route.out + ' ' + target.code);
  line('Least you accept', answer.leastAccepted + ' ' + target.code + ', or the order cancels itself');
  line('Route used', answer.venue);
  line('Prices compared', compared.map((item) => item.place + ' ' + item.out + (item.used ? ' (used, best after fees)' : '')).join(' | '));
  if (answer.aboveIssuerValue !== null) line('Fair-price check', 'you pay $' + paid.toFixed(4) + ' each, the issuer values it at $' + answer.issuerValue + ' (' + (answer.aboveIssuerValue * 100).toFixed(2) + '% apart)');
  line('Issued by', target.domain + ' (' + target.issuer + ')');
  if (answer.unsignedTransaction) {
    if (answer.problems.length) line('Before you sign', answer.problems.join(' '));
    console.log('\nUnsigned transaction for ' + ask.account + ':\n' + answer.unsignedTransaction);
  } else if (ask.account) {
    console.log('\nThis order goes through ' + answer.venue + '. The app builds that transaction: ' + APP + '/app');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
