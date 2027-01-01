# AGENTS.md

Solara lets a person buy tokenized bonds, yield dollars, metals, currencies and stock tokens on Stellar, from their own wallet. This file tells a person or an agent how to run it and how to check what the README says.

Built for Stellar Hacks: Full Orbit. The first commit is dated 26 December 2026.

## How to run

Needs Node 20 or later and pnpm 10.

```sh
pnpm install
cp .dev.vars.example .dev.vars
pnpm dev
```

`pnpm dev` prints the local address, `http://localhost:5173` by default. Open `/app`, press **Try it on testnet with play money**, then **Buy**, then **Confirm with play money**. You get a real testnet transaction and a receipt link.

No key is needed. `SODAX_API_KEY` in `.dev.vars` only switches on the Stocks shelf. Do not commit `.dev.vars`.

The same app runs at https://solara.xfajarr-web3.workers.dev/app.

## Ask from a terminal

```sh
pnpm quote "US bonds with 100 USDC"
pnpm quote "gold with 50 XLM" --json
pnpm quote "US bonds with 10 XLM" --for <G address>
```

The first prints a live mainnet answer: the amount, the least accepted, the route used after fees, every price that was compared, and the issuer's own value for bonds. `--json` prints the same as JSON. `--for` adds the unsigned transaction for that account, when the order goes through the Stellar exchange. Nothing is signed or sent. It needs network: Horizon for the exchange quote, and the live app for the router and issuer prices.

## Check the claims

| Claim | How to check | What you should see |
| --- | --- | --- |
| The catalogue, order planning and the built transaction are correct | `pnpm check` | `offline checks passed for 38 assets`. No network is used. The lines about an address giving 429 or 503 come from a test of the fallback |
| Types | `pnpm typecheck` | Exits with 0 |
| The product answers a buy sentence with live mainnet data | `pnpm quote "US bonds with 100 USDC"` | An amount of USTRY, a route, at least two prices compared, and a fair-price check against the issuer |
| Every listed asset exists on mainnet and matches its issuer's `stellar.toml` | `pnpm check:live` | Passes. Needs network |
| A buy on the Stellar exchange works end to end | `pnpm testnet` | `testnet checks passed`. It creates and funds its own test account on the first run |
| A swap through the XOXNO router works | `pnpm testnet:router` | Passes on testnet |
| A deposit into a Blend pool and a withdrawal work | `pnpm testnet:earn` | Passes on testnet |
| A bond was bought on mainnet through Solara | `curl https://horizon.stellar.org/transactions/9372694be889a924e934ed4171b692cf9410c3a6bbe1b47d43331ba72e586a2c` | `"successful": true`, one `change_trust` and one `path_payment_strict_send` for USTRY |
| A second bond purchase on mainnet | `curl https://horizon.stellar.org/transactions/ada34bf588880444873155201cc314dc24d073059f5b67dd5107581d80616cc4` | `"successful": true` |
| A stock token order ran on mainnet through SODAX | `curl https://horizon.stellar.org/transactions/a84469374b1899ac0418e6477b92483bc3eff6cb7f6ee2fb0c5905c4b0261005` and `.../8e7ae2a82e6555b8236c708eb32db7e4590ecb806d4c7254f1cc28ff614d8549` | Both successful. The first sends 10 XLM, the second delivers 0.0076773 NVDA |
| Use recorded by the backend | `curl "https://solara-api.xfajarr-web3.workers.dev/v1/stats?network=testnet"` and the same with `network=public` | Counts of wallets and actions. The server reads each transaction from Stellar itself |

Contract addresses are in the README under "Built on Stellar".

## Where things are

| Path | What it holds |
| --- | --- |
| `app/lib/stellar/catalog.ts` | The 38 listed assets and the tokens you can pay with |
| `app/lib/stellar/quotes.ts` | Quotes from Horizon and the router, and the choice between them after fees |
| `app/lib/stellar/buy.ts` | Planning an order and building the transaction |
| `app/lib/stellar/router.ts`, `app/lib/orders/` | Router and stock orders, with the checks that refuse a changed approval |
| `app/lib/stellar/earn.ts` | Deposits and withdrawals for Blend, BLNT and Gami Labs |
| `app/components/BuyFlow.tsx`, `app/components/ReviewSheet.tsx` | The Buy sentence and the review sheet |
| `app/routes/` | Pages and server routes |
| `api/` | A separate Worker (Hono, D1) that records completed actions and serves market data |
| `mobile/` | The Android app (Expo). It shares `app/lib` |
| `tools/check.mjs` | The offline assertions, including tamper tests |
| `tools/quote.mjs` | The terminal quote: sentence in, live answer out |
| `tools/testnet.mjs`, `tools/router-testnet.mjs`, `tools/earn-testnet.mjs` | End-to-end runs on testnet |

## What is not done

- No mainnet Earn deposit is linked yet. Deposits run the same code as on testnet.
- Stock token orders have run once on mainnet, for Nvidia. SODAX has no testnet.
- Testnet mode buys a test token named SOLARA, because the real issuers are not on testnet.
- Repeat buys are reminders. Nothing buys on its own.
- Solara does not pay network fees for you.
- On Android, sign-in and signing have not been run end to end on a phone. Stock tokens cannot be bought in it.
- Not audited.

## When you change code

- Run `pnpm check` and `pnpm typecheck` before you commit.
- Never commit `.dev.vars`, `backup/` or `.testnet-keys.json`.
- Use conventional commit messages.
