import testnetToken from "./testnet.json" with { type: "json" };
import type { Access, Asset, Catalog, NetworkId, Shelf, Source, Unit } from "./types.ts";

type Listing = {
  code: string;
  issuer: string;
  domain: string;
  shelf: string;
  want: string;
  name: string;
  about: string;
  access?: Access;
  unit?: Unit;
};

const ETHERFUSE = "GCRYUGD5NVARGXT56XEZI5CIFCQETYHAPQQTHO2O3IQZTHDH4LATMYWC";
export const SODAX_ISSUER = "GDYUTHY75A7WUZJQDPOP66FB32BOYGZRXHWTWO4Q6LQTANT5X3V5HNFA";
const ZEAM = "zeam.money";
const EURC_ISSUER = "GDHU6WRG4IEQXM5NZ4BMPKOXHW76MZM4Y2IEMFDVXBSDP6SJY4ITNPP2";
const KIT_ICONS: Record<string, string> = { USTRY: "ustry.webp", EURC: "eurc.webp" };
const LOGO_ON_DARK = new Set(["QQQ", "AMZN"]);

export const USDC: Source = { id: "USDC", code: "USDC", issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN", label: "USDC", dollar: true, icon: "assets/tokens/usdc.webp", art: true };

export const SOURCES: Source[] = [
  USDC,
  { id: "native", code: "XLM", issuer: null, label: "XLM", icon: "assets/tokens/xlm.webp", art: true },
  { id: "EURC:" + EURC_ISSUER, code: "EURC", issuer: EURC_ISSUER, label: "EURC", icon: "assets/tokens/eurc.webp", art: true }
];

export const SHELVES: Shelf[] = [
  { id: "bonds", title: "Bonds", note: "Tokens backed by sovereign debt, issued by Etherfuse." },
  { id: "dollars", title: "Yield dollars", note: "Dollar tokens that pass on interest to holders." },
  { id: "stocks", title: "Stocks", note: "Robinhood stock tokens brought to Stellar by SODAX. They follow the share price and give no shareholder rights." },
  { id: "metals", title: "Metals", note: "Gold and other metals as tokens, priced by the gram or the troy ounce." },
  { id: "currencies", title: "Currencies", note: "Stablecoins for euros, pounds, rand and other money, plus a few more dollars." }
];

const bond = (code: string, want: string, name: string, about: string): Listing => ({ code, issuer: ETHERFUSE, domain: "etherfuse.com", shelf: "bonds", want, name, about });

const stock = (code: string, want: string, name: string): Listing => ({
  code, issuer: SODAX_ISSUER, domain: "www.sodax.com", shelf: "stocks", want, name, access: "venue",
  about: "SODAX holds this token on Stellar against the Robinhood stock token locked on Robinhood Chain. It follows the share price but gives no shareholder rights."
});

const metal = (code: string, issuer: string, want: string, name: string, about: string): Listing => ({ code, issuer, domain: "mintx.co", shelf: "metals", want, name, about, unit: { name: "gram", of: want } });

const currency = (code: string, issuer: string, domain: string, want: string, name: string, about: string): Listing => ({ code, issuer, domain, shelf: "currencies", want, name, about });

const LISTINGS: Listing[] = [
  bond("USTRY", "US bonds", "US Treasury notes", "Backed by US Treasury notes."),
  bond("CETES", "Mexican bonds", "Mexican CETES", "Backed by short-term debt issued by Mexico's Ministry of Finance."),
  bond("TESOURO", "Brazilian bonds", "Brazilian Tesouro", "Backed by bonds issued by the Brazilian government."),
  bond("EUROB", "European bonds", "European government bonds", "Backed by a collection of bonds from European Union countries."),
  bond("GILTS", "UK bonds", "UK gilts", "Backed by short-term UK government gilts."),
  bond("KTB", "Korean bonds", "Korean Treasury bonds", "Backed by short-term Korean Treasury bonds."),

  { code: "USDY", issuer: "GAJMPX5NBOG6TQFPQGRABJEEB2YE7RFRLUKJDZAZGAD5GFX4J7TADAZ6", domain: "ondo.finance", shelf: "dollars", want: "dollars with interest", name: "Ondo US Dollar Yield", about: "A token for yield-bearing US bank deposits. Its price rises as interest accrues." },
  { code: "yUSDC", issuer: "GDGTVWSM4MGS4T7Z6W4RPWOCHE2I6RDFCIFZGS3DOA63LWQTRNZNTTFF", domain: "ultracapital.xyz", shelf: "dollars", want: "USDC with interest", name: "Ultra Capital yield USDC", about: "Interest-earning USDC. The issuer says 1 yUSDC is redeemable for 1 USDC through its anchor." },
  { code: "BENJI", issuer: "GBHNGLLIE3KWGKCHIKMHJ5HVZHYIK7WTBE4QF5PLAKL4CJGSEU7HZIW5", domain: "www.franklintempleton.com", shelf: "dollars", want: "a money market fund", name: "Franklin OnChain US Government Money Fund", access: "issuer", about: "One BENJI is one share of the fund. Franklin Templeton approves every holder, so it cannot be bought on a DEX." },

  stock("NVDA", "Nvidia stock", "NVIDIA"),
  stock("AAPL", "Apple stock", "Apple"),
  stock("TSLA", "Tesla stock", "Tesla"),
  stock("GOOGL", "Google stock", "Alphabet"),
  stock("AMZN", "Amazon stock", "Amazon"),
  stock("MSFT", "Microsoft stock", "Microsoft"),
  stock("META", "Meta stock", "Meta"),
  stock("COIN", "Coinbase stock", "Coinbase"),
  stock("SPY", "the S&P 500", "S&P 500 ETF"),
  stock("QQQ", "the Nasdaq 100", "Nasdaq-100 ETF"),
  stock("SGOV", "a Treasury fund", "0-3 month Treasury ETF"),
  stock("GLD", "a gold fund", "Gold ETF"),

  {
    code: "XAUZ", issuer: "GD3MMNHD5U5H732GTLYO7DZVUNGPVP462KVNFO4HALNPP6C7ESQAGOLD", domain: ZEAM, shelf: "metals", want: "gold by the ounce", name: "Zeam Gold", unit: { name: "ounce", of: "gold" },
    about: "One XAUZ is one troy ounce of gold. The issuer says it is backed by the gold tokens PAXG and XAUT held in reserve, and that it cannot be withdrawn as physical gold yet."
  },
  metal("GOLD", "GBC5ZGK6MQU3XG5Y72SXPA7P5R5NHYT2475SNEJB2U3EQ6J56QLVGOLD", "gold", "Gold gram", "The issuer says 1 GOLD equals 1 gram of redeemable 24K gold. On 25 Dec 2026 it traded about a third below the market price of gold."),
  metal("SLVR", "GBZVELEQD3WBN3R3VAG64HVBDOZ76ZL6QPLSFGKWPFED33Q3234NSLVR", "silver", "Silver gram", "The issuer says 1 SLVR equals 1 gram of redeemable 99.9% silver."),
  metal("PLAT", "GBIMVJJJOTAKJYWJIY5YEXDZ4QIWQZLRJ4BXVHKH6EXWQ3WAEYBTPLAT", "platinum", "Platinum gram", "The issuer says 1 PLAT equals 1 gram of redeemable platinum."),
  metal("PALL", "GCQ5ZYECTNYW6BZ47AZN6M5BXKV7ZZ24XPNHPSYZVUDVK7CIITOMPALL", "palladium", "Palladium gram", "The issuer says 1 PALL equals 1 gram of redeemable palladium."),

  currency("EURC", EURC_ISSUER, "circle.com", "euros", "Euro", "Circle's euro stablecoin."),
  currency("AUDD", "GDC7X2MXTYSAKUUGAIQ7J7RPEIM7GXSAIWFYWWH4GLNFECQVJJLB2EEU", "audd.digital", "Australian dollars", "Australian dollar", "A fiat-backed Australian dollar stablecoin."),
  currency("NGNC", "GASBV6W7GGED66MXEVC7YZHTWWYMSVYEY35USF2HJZBLABLYIFQGXZY6", "ngnc.online", "Nigerian naira", "Nigerian naira", "The issuer says it is pegged 1:1 to the Nigerian naira."),
  currency("ARS", "GCYE7C77EB5AWAA25R5XMWNI2EDOKTTFTTPZKM2SR5DI4B4WFD52DARS", "api.anclap.com", "Argentine pesos", "Argentine peso", "Anclap's digital Argentine peso."),
  currency("PEN", "GA4TDPNUCZPTOHB3TKUYMDCRVATXKEADH7ZEYEBWJKQKE2UBFCYNBPEN", "api.anclap.com", "Peruvian soles", "Peruvian sol", "Anclap's digital Peruvian sol."),
  currency("ZARZ", "GAROH4EV3WVVTRQKEY43GZK3XSRBEYETRVZ7SVG5LHWOAANSMCTJBB3U", ZEAM, "South African rand", "South African rand", "A fiat-backed rand stablecoin issued by Zeam."),
  currency("PYUSD", "GDQE7IXJ4HUHV6RQHIUPRJSEZE4DRS5WY577O2FY6YQ5LVWZ7JZTU2V5", "token-metadata.paxos.com", "PayPal dollars", "PayPal USD", "PayPal's dollar stablecoin, issued by Paxos."),
  currency("GBPZ", "GCTG4YT2ZTYRODK5JCXFJ6V7P6HMQ62L27PPG5UGK57VUFDJ7DFDGBPZ", ZEAM, "British pounds", "Zeam GBP", "A token from Zeam that follows the British pound. The issuer says it cannot be redeemed for pounds."),
  currency("EURZ", "GAM5BKSKTHYS6IE4OUHCISGI6YVH75XIMOCG4RB5TR74KZDJRSNKEURZ", ZEAM, "Zeam euros", "Zeam EUR", "A euro token from Zeam. The issuer publishes no redemption terms for it."),
  currency("EURMTL", "GACKTN5DAZGWXRWB2WLM6OPBDHAMT6SJNGLJZPQMEZBUR4JUGBX2UK7V", "mtlf.me", "Montelibero euros", "EURMTL", "A euro token from the Montelibero foundation, a community group in Montenegro. It says each one is fully reserved and can be exchanged for a euro there."),
  currency("USDZ", "GAKTLPC4ZV37SSCITQ5IS5AQ4WPF4CF4VZJQPPAROSGXMYOATF5U6XPR", ZEAM, "Zeam dollars", "Zeam USD", "A dollar token from Zeam. The issuer says it is backed 1:1 by dollars and can be redeemed through the Zeam app."),
  currency("USDGLO", "GBBS25EGYQPGEZCGCFBKG4OAGFXU6DSOQBGTHELLJT3HZXZJ34HWS6XV", "app.glodollar.org", "Glo dollars", "Glo Dollar", "A dollar stablecoin whose reserve income funds charities. The issuer says it is redeemable 1:1 for US dollars through Brale.")
];

export const ASSETS: Asset[] = LISTINGS.map((listing) => ({
  access: "quote",
  ...listing,
  id: listing.code + ":" + listing.issuer,
  icon: "assets/tokens/" + (KIT_ICONS[listing.code] || listing.code.toLowerCase() + ".png"),
  art: listing.code in KIT_ICONS,
  logo: listing.shelf === "stocks" || listing.code === "BENJI",
  logoOnDark: LOGO_ON_DARK.has(listing.code)
}));

export const QUICK_PICKS = ["USTRY", "CETES", "USDY", "XAUZ", "EURC", "GBPZ"];

const TEST_SHELF: Shelf = { id: "test", title: "Test tokens", note: "Play money on the Stellar test network." };

const TEST_USDC: Asset = {
  code: "USDC",
  issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
  id: "USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
  domain: "testnet",
  shelf: "test",
  access: "quote",
  name: "Test USDC",
  want: "test dollars",
  about: "Circle's USDC on the Stellar test network. It has no value.",
  icon: "assets/tokens/usdc.webp",
  art: true
};

export function catalogFor(networkId: NetworkId): Catalog {
  if (networkId !== "testnet") return { assets: ASSETS, sources: SOURCES, shelves: SHELVES };
  const assets: Asset[] = [TEST_USDC];
  if (testnetToken.issuer) assets.unshift({
    code: testnetToken.code,
    issuer: testnetToken.issuer,
    id: testnetToken.code + ":" + testnetToken.issuer,
    domain: "testnet",
    shelf: "test",
    access: "quote",
    name: "Solara test token",
    want: "a test token",
    about: "Play money on the Stellar test network. It has no value.",
    icon: "assets/brand/solara-app-icon.svg"
  });
  return { assets, sources: SOURCES.filter((source) => !source.issuer), shelves: [TEST_SHELF] };
}
