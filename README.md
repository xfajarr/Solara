# Solara

Build wealth a little every week: buy tokenized stocks, bonds, gold and yield dollars on Stellar from your own wallet, from $10, and repeat the buy weekly or monthly.

You say what you want and how much you have ("I want US bonds with 100 USDC"), Solara shows what you would get and whether the price is fair, and you sign the order in your wallet. Solara never holds your money or keys.

- **Live:** https://solara.xfajarr-web3.workers.dev
- **Try it without a wallet:** open the app, press "Try it on testnet with play money", then buy. Three clicks, and it ends with a receipt on Stellar Expert.

![The Buy screen: "I want US bonds with 100 USDC", about 92.135 USTRY, and a fair-price check against the issuer's own value](docs/buy.png)

## The problem

Stellar carries tokenized government bonds, dollars that pay interest, gold and stock tokens. A person who holds USDC has no single place to see which of them they can buy, what they would pay, and who issued them. Each asset sits behind a different issuer page, exchange screen or contract, and most of those expect you to know trustlines, paths and slippage first.

## How it works

```mermaid
flowchart LR
  A["I want US bonds<br>with 100 USDC"] --> B["Quote on the Stellar exchange<br>and the XOXNO router"]
  B --> C["Keep the better price,<br>compare with the issuer value"]
  C --> D["Review: you pay, you get,<br>the least you accept"]
  D --> E["Sign in your wallet"]
  E --> F["Receipt on Stellar Expert,<br>asset in Holdings"]
```

1. **Say what you want.** Pick an asset, an amount and what you pay with (USDC, XLM or EURC).
2. **Two quotes.** Solara asks Stellar's built-in exchange for the best path and asks the XOXNO router, then uses the one that gives more.
3. **Fair-price check.** For Etherfuse bonds, the issuer's published value is shown next to the price you pay.
4. **Review.** One sheet shows what you pay, what you get, and the least you accept. Below that amount the order cancels itself.
5. **Sign.** The order is built in the browser and signed in your wallet. If you do not hold the asset yet, the trustline is added in the same transaction.
6. **Receipt.** A link to the transaction on Stellar Expert, and the asset appears in Holdings.
7. **Repeat.** Set the same buy for every week or month. Solara reminds you when it is due and you confirm it in your wallet.

Also in the app: **Earn** compares yearly rates for what you hold and deposits into Blend, BLNT and Gami Labs. **Holdings** lists balances and what you did in Solara. **Pro** mode adds a catalogue sorted by weekly volume and a page per asset with its price chart.

## What is real and what is not

**Real, on mainnet**

- 38 assets: 6 bonds, 3 yield dollars, 12 stock tokens, 5 metals and 12 currencies. `pnpm check:live` compares each one with its issuer account on Horizon (home domain, authorization flag) and with the issuer's `stellar.toml`.
- Quotes, prices, issuer bond values, pool rates and weekly volume are live. Nothing on the mainnet screens is sample data.
- Orders are built in the browser and signed in the user's own wallet (Freighter, LOBSTR, xBull and others through Stellar Wallets Kit).

**Proven end to end on testnet**

- A buy through the Stellar exchange: `pnpm testnet`, and the play-money mode in the live app. Example receipt: [7da1d70e…](https://stellar.expert/explorer/testnet/tx/7da1d70e5340f6ef8c718f130744aeaa7d67fad75e1208519e0f4e51d2af6169)
- A swap through the XOXNO router: `pnpm testnet:router`
- A deposit into a Blend pool and a withdrawal from it: `pnpm testnet:earn`

**Not done yet**

- No mainnet purchase or deposit is linked here yet. The mainnet path runs the same code as testnet.
- Stock token orders are built and checked up to the unsigned order, and have never been executed. SODAX has no testnet.
- Testnet mode buys a test token named SOLARA, because the real issuers do not exist on testnet.
- Repeat buys are reminders. The plan is saved in the browser and you confirm each buy in your wallet. Nothing buys on its own.
- Solara does not pay network fees for you, so the wallet needs a little XLM.
- Solara has no contract of its own. It calls the ones listed below. It has not been audited.

## What it uses on Stellar

| Used for | What | Address or source |
| --- | --- | --- |
| Best path, order, price history | Stellar's built-in exchange through Horizon (path payments, trade aggregations) | `horizon.stellar.org` |
| Second quote and routed swaps | XOXNO router | `CCVENFSVCBYDHVOACFZXMNNYVOZ3LKXPZYU5LUI4N7KTXOKRVYD7F3TR` |
| A third price, shown for comparison only | Stellar Broker | `api.stellar.broker` |
| Bonds and their issuer value | Etherfuse | `api.etherfuse.com` |
| Stock tokens | SODAX (Robinhood stock tokens), blocked in restricted countries | `CCGF33A4CO6D3BXFEKPXVCFCZBK76I3AQOZK6KIKRPAWAZR3632WHCJ3` |
| Currency reference prices | Reflector forex oracle | `CBKGPWGKSKZF52CFHMTRR23TBWTPMRDIYZ4O2P5VS65BMHYH4DXMCJZC` |
| Earn deposits | Blend pools: Fixed, YieldBlox, Fixed v2.1 | `CAJJZSGM…`, `CCCCIQSD…`, `CBAKAZUE…` |
| Earn deposits | BLNT Fixed Pool V3 | `CACSQWCM…` |
| Earn deposits | Gami Labs earnUSDC and earnXLM vaults | `CCL3WITW…`, `CC6TRAPQ…` |
| Pool rates | DeFiLlama yields | `yields.llama.fi` |

Full pool and vault addresses are in [`app/lib/stellar/venues.ts`](app/lib/stellar/venues.ts); network settings are in [`app/lib/stellar/networks.ts`](app/lib/stellar/networks.ts).

## Run it

```sh
pnpm install
cp .dev.vars.example .dev.vars
pnpm dev
```

The app runs without any key. `SODAX_API_KEY` is only needed for the Stocks shelf.

## Checks

```sh
pnpm typecheck        # types
pnpm check            # 229 offline assertions, no network needed
pnpm check:live       # every listed asset against Horizon and the issuer's stellar.toml
pnpm testnet          # creates a test token and buys it on Stellar testnet
pnpm testnet:router   # swaps through the router on testnet
pnpm testnet:earn     # deposits into a Blend pool on testnet and withdraws
```

`pnpm check` covers the catalogue, how an order is planned (trustline, reserve, minimum received), the exact transaction that is built, and tamper tests: a router, stock or Earn approval that moves a different amount, a different token or pays a different address is refused before the wallet opens.

## Stack

React Router 8 (framework mode), React 19, Vite, Cloudflare Workers, `@stellar/stellar-sdk`, Stellar Wallets Kit, liveline.

## Backend

`api/` is a separate Worker built with Hono. It keeps a record of completed buys, deposits and withdrawals in a D1 database and serves activity and market data.

- `POST /v1/activity` takes a network and a transaction hash. The server reads the transaction from Stellar and works out the wallet, the kind of action and the amounts itself, so nothing the browser claims is trusted.
- `GET /v1/activity?network=&wallet=` lists what a wallet did in Solara.
- `GET /v1/stats` returns wallets active today and in the past 30 days, plus totals.
- `GET /v1/markets` returns price, weekly change, weekly volume, size and holders for every listed asset, worked out from Horizon and refreshed by a scheduled job.

```sh
cd api
pnpm install
pnpm dev         # http://127.0.0.1:8790
pnpm typecheck
```

## Status

Built for Stellar Hacks: Full Orbit. Not audited. Prices are live estimates. Not investment advice.

Icons: Solar by 480 Design, CC BY 4.0.
