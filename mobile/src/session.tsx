import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { loadMarkets } from "~/lib/markets";
import type { Market } from "~/lib/markets";
import { parseAmount } from "~/lib/stellar/amounts";
import { catalogFor } from "~/lib/stellar/catalog";
import { NETWORKS } from "~/lib/stellar/networks";
import type { Account, Asset, Catalog, Network, NetworkId, Source } from "~/lib/stellar/types";
import { API_ORIGIN } from "@/config";
import { usePlayWallet } from "@/hooks/usePlayWallet";
import type { PlayWallet } from "@/hooks/usePlayWallet";
import { usePrivyWallet } from "@/hooks/usePrivyWallet";
import type { PrivyWallet } from "@/hooks/usePrivyWallet";
import { useRemote } from "@/hooks/useRemote";
import type { Remote } from "@/hooks/useRemote";
import { reopenPlayWallet, signWithPlayWallet } from "@/lib/playWallet";
import type { Intent } from "@/lib/signingRule";

export type Mode = "lite" | "pro";
export type WalletView = "home" | "receive";

export type Wallet = { address: string | null; account: Remote<Account | null>; sign: (xdr: string, intent: Intent) => Promise<string> };

type Launch = { mode: Mode; address: string | null };

type Session = {
  mode: Mode;
  setMode: (mode: Mode) => void;
  network: Network;
  testnet: boolean;
  switchNetwork: (next: NetworkId) => void;
  catalog: Catalog;
  markets: Remote<Map<string, Market>>;
  selected: Asset;
  select: (id: string) => void;
  source: Source;
  pickSource: (id: string) => void;
  held: Source;
  pickHeld: (id: string) => void;
  amountText: string;
  amount: string | null;
  amountTyped: boolean;
  setAmountText: (text: string, typed?: boolean) => void;
  play: PlayWallet;
  privy: PrivyWallet;
  wallet: Wallet;
  walletView: WalletView | null;
  showWallet: (view: WalletView | null) => void;
};

const MODE_KEY = "solara.mode";
const START_AMOUNT: Record<NetworkId, string> = { public: "100", testnet: "25" };

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider above it");
  return session;
}

async function readLaunch(): Promise<Launch> {
  const [mode, address] = await Promise.all([AsyncStorage.getItem(MODE_KEY).catch(() => null), reopenPlayWallet().catch(() => null)]);
  return { mode: mode === "pro" ? "pro" : "lite", address };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [launch, setLaunch] = useState<Launch | null>(null);

  useEffect(() => {
    readLaunch().then(setLaunch);
  }, []);

  return launch && <LaunchedSession launch={launch}>{children}</LaunchedSession>;
}

function LaunchedSession({ launch, children }: { launch: Launch; children: ReactNode }) {
  const firstNetwork: NetworkId = launch.address ? "testnet" : "public";
  const [mode, setModeState] = useState(launch.mode);
  const [networkId, setNetworkId] = useState(firstNetwork);
  const [selectedId, select] = useState("");
  const [sourceId, pickSource] = useState("");
  const [heldId, pickHeld] = useState("");
  const [amountInput, setAmountInput] = useState({ text: START_AMOUNT[firstNetwork], typed: false });
  const [walletView, setWalletView] = useState<WalletView | null>(null);
  const markets = useRemote("markets", (signal) => loadMarkets(API_ORIGIN, signal));
  const play = usePlayWallet(launch.address);
  const privy = usePrivyWallet();
  const catalog = useMemo(() => catalogFor(networkId), [networkId]);

  const setMode = (next: Mode) => {
    setModeState(next);
    AsyncStorage.setItem(MODE_KEY, next).catch(() => undefined);
  };

  const switchNetwork = (next: NetworkId) => {
    if (next === networkId) return;
    if (next === "public") play.close();
    setNetworkId(next);
    select("");
    pickSource("");
    pickHeld("");
    setAmountInput({ text: START_AMOUNT[next], typed: false });
  };

  const start = () => {
    switchNetwork("testnet");
    return play.start();
  };

  const showWallet = (next: WalletView | null) => {
    if (next === null && walletView === "receive") privy.account.reload();
    privy.clearProblem();
    setWalletView(next);
  };

  const network = NETWORKS[networkId];
  const wallet: Wallet = networkId === "testnet"
    ? { address: play.address, account: play.account, sign: async (xdr) => signWithPlayWallet(xdr, play.address ?? "", network.passphrase) }
    : { address: privy.address, account: privy.account, sign: (xdr, intent) => privy.sign(network, xdr, intent) };

  const session: Session = {
    mode,
    setMode,
    network,
    testnet: networkId === "testnet",
    switchNetwork,
    catalog,
    markets,
    selected: catalog.assets.find((asset) => asset.id === selectedId) ?? catalog.assets[0],
    select,
    source: catalog.sources.find((source) => source.id === sourceId) ?? catalog.sources[0],
    pickSource,
    held: catalog.sources.find((source) => source.id === heldId) ?? catalog.sources[0],
    pickHeld,
    amountText: amountInput.text,
    amount: parseAmount(amountInput.text),
    amountTyped: amountInput.typed,
    setAmountText: (text, typed = false) => setAmountInput({ text, typed }),
    play: { ...play, start },
    privy,
    wallet,
    walletView,
    showWallet
  };

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
