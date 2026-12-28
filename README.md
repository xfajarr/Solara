# Solara

Build wealth a little every week: buy tokenized stocks, bonds, gold and yield dollars on Stellar from your own wallet, from $10, and repeat the buy weekly or monthly.

You say what you want and how much you have ("I want US bonds with 100 USDC"), Solara shows what you would get, and you sign the order in your wallet. Solara never holds your money or keys.

Live: https://solara.xfajarr-web3.workers.dev

## What it does

- **One sentence to buy.** Pick an asset, type an amount, pick what you pay with.
- **Best price found.** Each order is quoted on the Stellar DEX and through the XOXNO router, and the better one is used.
- **Stock tokens.** Robinhood stock tokens are filled through SODAX (mainnet only, blocked in restricted countries).
- **Issuer check.** For Etherfuse bonds, the issuer's own value is shown next to the price you pay.
- **Price chart.** History from trades on the Stellar exchange, drawn with liveline.
- **Earn.** Compares yearly rates for what you hold.
- **Two modes.** Easy is the one-sentence buy. Pro is a brokerage-style app: a catalogue sorted by weekly volume, a page per asset with its chart, and a portfolio with total value.
- **Testnet mode.** A play-money wallet and a faucet button to try the whole flow.

## Stack

React Router 8 (framework mode), React 19, Vite, Cloudflare Workers, `@stellar/stellar-sdk`, Stellar Wallets Kit, liveline.

## Run it

```sh
pnpm install
cp .dev.vars.example .dev.vars
pnpm dev
```

```sh
pnpm typecheck   # types
pnpm check       # offline checks of the catalogue, order plans and order tamper tests
pnpm testnet     # creates a test token and buys it on Stellar testnet
pnpm deploy      # Cloudflare Workers
```

## Backend

`api/` is a separate Worker built with Hono. It keeps a record of completed buys, deposits and withdrawals in a D1 database and serves activity and usage numbers.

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
