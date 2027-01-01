<h1 align="center">Solara</h1>

<p align="center">
  <strong>Build wealth a little every week.</strong><br>
  Buy tokenized stocks, bonds, gold and yield dollars on Stellar, from your own wallet, from $2.
</p>

<p align="center">
  <a href="https://solara.xfajarr-web3.workers.dev"><img alt="App status" src="https://img.shields.io/website?url=https%3A%2F%2Fsolara.xfajarr-web3.workers.dev&label=app&up_message=live&down_message=down"></a>
  <a href="#checks"><img alt="229 offline assertions" src="https://img.shields.io/badge/checks-229%20offline%20assertions-2ea44f"></a>
  <img alt="Stellar mainnet and testnet" src="https://img.shields.io/badge/Stellar-mainnet%20%2B%20testnet-111111?logo=stellar&logoColor=white">
  <img alt="38 real-world assets" src="https://img.shields.io/badge/real--world%20assets-38-e8a317">
  <img alt="Built for Stellar Hacks: Full Orbit" src="https://img.shields.io/badge/Stellar%20Hacks-Full%20Orbit-6f42c1">
  <img alt="Last commit" src="https://img.shields.io/github/last-commit/xfajarr/Solara">
</p>

<p align="center">
  <a href="https://solara.xfajarr-web3.workers.dev"><strong>Open the app</strong></a>
  &nbsp;·&nbsp;
  <a href="#try-it-in-one-minute">Try it in one minute</a>
  &nbsp;·&nbsp;
  <a href="#what-is-real-and-what-is-not">What is real and what is not</a>
</p>

<p align="center">
  <img src="docs/buy.png" width="820" alt="The Buy screen: I want US bonds with 100 USDC, about 92.135 USTRY, and a fair-price check against the issuer's own value">
</p>

## Try it in one minute

No wallet and no money needed.

1. Open **https://solara.xfajarr-web3.workers.dev/app**
2. Press **Try it on testnet with play money**
3. Press **Buy**, then **Confirm with play money**

You get a receipt on Stellar Expert, and the asset shows up in Holdings.

Or ask from a terminal, with live mainnet prices and no wallet:

```sh
pnpm install
pnpm quote "US bonds with 100 USDC"
```

```
I want US bonds with 100 USDC  (Stellar mainnet, live)

You would get about:  92.0990627 USTRY
Least you accept:     91.178072 USTRY, or the order cancels itself
Route used:           Stellar DEX, direct
Prices compared:      Stellar DEX 92.0990627 (used, best after fees) | Stellar Broker (shown only) 92.0990627 | XOXNO router 91.9059614
Fair-price check:     you pay $1.0858 each, the issuer values it at $1.085521 (0.02% apart)
Issued by:            etherfuse.com (GCRYUGD5NVARGXT56XEZI5CIFCQETYHAPQQTHO2O3IQZTHDH4LATMYWC)
```

Add `--json` for a machine-readable answer, or `--for <your G address>` to get the unsigned transaction to sign in any Stellar wallet.

## Proof

| What | Where to check it |
| --- | --- |
| The app runs | https://solara.xfajarr-web3.workers.dev/app |
| A bond bought on mainnet through Solara | [Receipt](https://stellar.expert/explorer/public/tx/9372694be889a924e934ed4171b692cf9410c3a6bbe1b47d43331ba72e586a2c): 10 XLM for 0.9874 USTRY, trustline added in the same transaction |
| A stock token order on mainnet | [Order](https://stellar.expert/explorer/public/tx/a84469374b1899ac0418e6477b92483bc3eff6cb7f6ee2fb0c5905c4b0261005) and [delivery](https://stellar.expert/explorer/public/tx/8e7ae2a82e6555b8236c708eb32db7e4590ecb806d4c7254f1cc28ff614d8549): 10 XLM for 0.0076773 NVDA through SODAX |
| A live mainnet quote with every price compared | `pnpm quote "US bonds with 100 USDC"` |
| A buy, a router swap and a Blend deposit on testnet | `pnpm testnet`, `pnpm testnet:router`, `pnpm testnet:earn` |
| 229 offline assertions, with tamper tests | `pnpm check` |
| Every claim next to the command that checks it | [`AGENTS.md`](AGENTS.md) |

## Android app

**[Download Solara-0.3.0.apk](https://github.com/xfajarr/Solara/releases/download/mobile-v0.3.0/Solara-0.3.0.apk)** (46 MB, Android 7 or later, arm64). [Release notes](https://github.com/xfajarr/Solara/releases/tag/mobile-v0.3.0).

- Sign in with Google or an email code. Privy holds the Stellar key, so there is no secret key to write down.
- Buy bonds, yield dollars, metals and currencies on mainnet through the Stellar exchange, or with play money on testnet.
- Earn and Holdings, on the same live data as the web app.

The code is in [`mobile/`](mobile) (Expo, React Native). It shares `app/lib` with the web app.

## The problem

People outside the United States already save in dollars on a blockchain. In a 2024 survey of 500 crypto users in each of Brazil, India, Indonesia, Nigeria and Turkey, 47% said saving money in dollars was one of their main goals for using stablecoins. In Nigeria it was 64% [1].

A dollar stablecoin pays no interest. The safe asset that does, a US Treasury bill, is hard to reach from abroad: an account at TreasuryDirect needs a US Social Security number and a US address, and bids start at $100 [2][3].

Tokenized assets remove that barrier. Real-world assets on Stellar grew from about $785 million to more than $5 billion during 2026 [4]: government bonds, dollars that pay interest, gold and stock tokens. But buying one still means knowing asset codes, issuer addresses, trustlines and which market has sellers. A person holding USDC has no single place to see what they can buy, what they would pay, and who issued it.

1. Castle Island Ventures and Brevan Howard Digital, [Stablecoins: The Emerging Market Story](https://castleisland.vc/wp-content/uploads/2024/09/stablecoins_the_emerging_market_story_091224.pdf), September 2024.
2. [31 CFR 363.11](https://www.law.cornell.edu/cfr/text/31/363.11), who may open a TreasuryDirect account.
3. TreasuryDirect, [Buying a marketable security](https://www.treasurydirect.gov/marketable-securities/buying-a-marketable-security/).
4. Stellar Development Foundation, [brief for Stellar Hacks: Full Orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail).

## Who it is for

A person who already holds USDC or XLM and wants to save in something steadier: a government bond, a dollar that pays interest, gold. They do not trade. They want to put a little away every week, from $2, and keep their own keys.

## What Solara does

- **One sentence to buy.** "I want US bonds with 100 USDC." You see what you get before you connect a wallet.
- **The better of two prices, after fees.** Every order is quoted on Stellar's built-in exchange and on the XOXNO router. The review sheet shows every price that was compared.
- **A fair-price check.** For bonds, the issuer's own value is shown next to the price you pay.
- **A habit, not a one-off.** Repeat the same buy every week or month. Solara reminds you, you confirm.
- **Your wallet, your keys.** Solara never holds your money. You sign every order yourself.

Also inside: **Earn** (compare yearly rates and deposit into Blend, BLNT and Gami Labs), **Holdings**, and a **Pro** mode with a catalogue and price charts.

## What is new

- **It starts from the saver, not the trader.** Most Stellar apps show order books and asset codes, or sell one issuer's asset. Solara compares across issuers and markets in plain words.
- **One sentence, for people and for agents.** The same order planner answers in the app and from a terminal, as text, as JSON, or as an unsigned transaction an agent can hand to a wallet.
- **The issuer's own value next to the market price**, so you can see when you would overpay for a bond.
- **One transaction** that adds the trustline, buys, and cancels itself if the price falls below the least you accept.
- **Built on what reached Stellar in 2026**: tokenized assets at more than $5 billion, and Blend v2.1 for Earn [4].

## How a buy works

<p align="center">
  <img src="docs/flow.png" width="820" alt="How a buy works: 1 Say it, I want US bonds with 100 USDC. 2 Best price, two routes are quoted and the better one is used. 3 Review what you pay, what you get and the least you accept. 4 Sign in your own wallet. 5 Yours, a receipt on Stellar and the asset in Holdings.">
</p>

If you do not hold the asset yet, the trustline is added in the same transaction. If the price moves below the least you accept, the order cancels itself.

## What is real and what is not

### ✅ Real, on mainnet

- **38 assets:** 6 bonds, 3 yield dollars, 12 stock tokens, 5 metals, 12 currencies. Each is checked against its issuer on Horizon and the issuer's `stellar.toml`.
- **Live data:** quotes, prices, issuer bond values, pool rates and weekly volume. No sample data on mainnet screens.
- **Your own wallet:** Freighter, LOBSTR, xBull and others through Stellar Wallets Kit.
- **A bond purchase:** 10 XLM for 0.9874 USTRY on the Stellar exchange, with the trustline added in the same transaction. [First receipt](https://stellar.expert/explorer/public/tx/9372694be889a924e934ed4171b692cf9410c3a6bbe1b47d43331ba72e586a2c), [second receipt](https://stellar.expert/explorer/public/tx/ada34bf588880444873155201cc314dc24d073059f5b67dd5107581d80616cc4).
- **A stock token order:** 10 XLM for 0.0076773 NVDA through SODAX. [Order](https://stellar.expert/explorer/public/tx/a84469374b1899ac0418e6477b92483bc3eff6cb7f6ee2fb0c5905c4b0261005), [delivery](https://stellar.expert/explorer/public/tx/8e7ae2a82e6555b8236c708eb32db7e4590ecb806d4c7254f1cc28ff614d8549).

### 🧪 Proven end to end on testnet

| What | How to see it |
| --- | --- |
| A buy on the Stellar exchange | Play-money mode in the live app, or `pnpm testnet`. [Example receipt](https://stellar.expert/explorer/testnet/tx/7da1d70e5340f6ef8c718f130744aeaa7d67fad75e1208519e0f4e51d2af6169) |
| A swap through the XOXNO router | `pnpm testnet:router` |
| A deposit into a Blend pool, then a withdrawal | `pnpm testnet:earn` |

### ⏳ Not done yet

- No mainnet Earn deposit is linked here yet. Deposits run the same code as on testnet.
- Stock token orders have run once on mainnet, for Nvidia. SODAX has no testnet, so they cannot be tried with play money.
- Testnet mode buys a test token named SOLARA, because the real issuers are not on testnet.
- Repeat buys are reminders. Nothing buys on its own.
- Solara does not pay network fees for you, so the wallet needs a little XLM.
- The Android app starts and quotes on a device, but sign-in and signing through Privy have not been run end to end on a phone yet. Stock tokens cannot be bought in it.
- Not audited.

## Built on Stellar

Solara has no contract of its own. It calls what already exists.

| Part of Stellar | Used for |
| --- | --- |
| Built-in exchange (Horizon) | Best path, the order itself, price history |
| XOXNO router | Second quote and routed swaps |
| Etherfuse | Bonds and the issuer's value for each |
| Blend, BLNT, Gami Labs | Earn deposits and withdrawals |
| SODAX | Robinhood stock tokens, blocked in restricted countries |
| Reflector | Reference prices for currencies |

<details>
<summary>Contract addresses</summary>

| What | Address |
| --- | --- |
| XOXNO router | `CCVENFSVCBYDHVOACFZXMNNYVOZ3LKXPZYU5LUI4N7KTXOKRVYD7F3TR` |
| SODAX asset manager | `CCGF33A4CO6D3BXFEKPXVCFCZBK76I3AQOZK6KIKRPAWAZR3632WHCJ3` |
| Reflector forex oracle | `CBKGPWGKSKZF52CFHMTRR23TBWTPMRDIYZ4O2P5VS65BMHYH4DXMCJZC` |
| Blend Fixed Pool | `CAJJZSGMMM3PD7N33TAPHGBUGTB43OC73HVIK2L2G6BNGGGYOSSYBXBD` |
| Blend YieldBlox Pool | `CCCCIQSDILITHMM7PBSLVDT5MISSY7R26MNZXCX4H7J5JQ5FPIYOGYFS` |
| Blend Fixed v2.1 Pool | `CBAKAZUEJBAFA2DCGBRS2WKJT3FNIMJBHTFL76AY7XMAVEINQNNIQWAO` |
| BLNT Fixed Pool V3 | `CACSQWCMKG45TUHCQ3LXHOB7YEEJH4W376ZHQPXH2IZ3TE4NJHFZMCY7` |
| Gami Labs earnUSDC vault | `CCL3WITWFFXIHV2I52ECV5DPIEOFSTU3PBPR53ILPLF2IP5KHECXRUTY` |
| Gami Labs earnXLM vault | `CC6TRAPQD3NK7THUKWPV5SL2JHKQGNXZVB6S6MVYFSLRWAKEFUWZKZ7J` |

Other sources: Stellar Broker (a third price, shown for comparison only), DeFiLlama (pool rates).

</details>

## How to run

```sh
pnpm install
cp .dev.vars.example .dev.vars
pnpm dev
```

No key is needed. `SODAX_API_KEY` only switches on the Stocks shelf.

[`AGENTS.md`](AGENTS.md) lists every claim on this page next to the command or link that checks it.

## Checks

```sh
pnpm check            # 229 offline assertions, no network needed
pnpm typecheck        # types
pnpm check:live       # every listed asset against Horizon and the issuer's stellar.toml
```

`pnpm check` covers the catalogue, how an order is planned, the exact transaction that is built, and tamper tests: an approval that moves a different amount, a different token or pays a different address is refused before the wallet opens.

<details>
<summary>Backend</summary>

`api/` is a separate Worker built with Hono. It records completed buys, deposits and withdrawals in a D1 database and serves activity and market data.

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

</details>

## Stack

React Router 8 (framework mode), React 19, Vite, Cloudflare Workers, `@stellar/stellar-sdk`, Stellar Wallets Kit, liveline.

## Status

Built for Stellar Hacks: Full Orbit. Not audited. Prices are live estimates. Not investment advice.

Icons: Solar by 480 Design, CC BY 4.0.
