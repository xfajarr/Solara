# Solara

Buy tokenized real-world assets on Stellar from your own wallet: bonds, yield dollars, stock tokens, metals and currencies.

You say what you want and how much you have ("I want US bonds with 100 USDC"), Solara shows what you would get, and you sign the order in your wallet. Solara never holds your money or keys.

Live: https://solara.xfajarr-web3.workers.dev

## What it does

- **One sentence to buy.** Pick an asset, type an amount, pick what you pay with.
- **Best price found.** Each order is quoted on the Stellar DEX and through the XOXNO router, and the better one is used.
- **Stock tokens.** Robinhood stock tokens are filled through SODAX (mainnet only, blocked in restricted countries).
- **Issuer check.** For Etherfuse bonds, the issuer's own value is shown next to the price you pay.
- **Price chart.** History from trades on the Stellar exchange, drawn with liveline.
- **Earn.** Compares yearly rates for what you hold.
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

## Status

Built for Stellar Hacks: Full Orbit. Not audited. Prices are live estimates. Not investment advice.

Icons: Solar by 480 Design, CC BY 4.0.
