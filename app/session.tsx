import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useMarkets } from "~/hooks/useMarkets";
import { trialWasOpen, useWallet } from "~/hooks/useWallet";
import { announceActivity, reportActivity } from "~/lib/activity";
import type { Market } from "~/lib/markets";
import { loadPlans, settled, storePlans } from "~/lib/plans";
import type { RepeatPlan } from "~/lib/plans";
import type { Wallet } from "~/hooks/useWallet";
import type { AppConfig } from "~/lib/settings.server";
import { parseAmount } from "~/lib/stellar/amounts";
import { catalogFor } from "~/lib/stellar/catalog";
import { NETWORKS } from "~/lib/stellar/networks";
import type { Asset, Catalog, Network, NetworkId, Source } from "~/lib/stellar/types";

export type Mode = "lite" | "pro";

type Session = {
  config: AppConfig;
  mode: Mode;
  setMode: (mode: Mode) => void;
  markets: Map<string, Market> | null;
  networkId: NetworkId;
  network: Network;
  testnet: boolean;
  catalog: Catalog;
  switchNetwork: (next: NetworkId) => void;
  selected: Asset | undefined;
  select: (id: string) => void;
  source: Source;
  pickSource: (id: string) => void;
  amountText: string;
  amount: string | null;
  amountTyped: boolean;
  setAmountText: (text: string, typed?: boolean) => void;
  wallet: Wallet;
  plans: RepeatPlan[];
  savePlan: (plan: RepeatPlan) => void;
  dropPlan: (id: string) => void;
  settlePlan: (id: string) => void;
  activityKey: number;
  announceActivity: (hash: string) => void;
  logActivity: (hash: string) => void;
};

const START_AMOUNT: Record<NetworkId, string> = { public: "100", testnet: "25" };
const MODE_KEY = "solara.mode";

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider above it");
  return session;
}

function relayed(network: Network, on: boolean): Network {
  if (!on || network.id !== "public" || typeof window === "undefined" || window.location.protocol !== "https:") return network;
  const { origin } = window.location;
  return { ...network, horizon: origin + "/api/horizon", sorobanRpc: origin + "/api/rpc" };
}

export function SessionProvider({ config, children }: { config: AppConfig; children: ReactNode }) {
  const [networkId, setNetworkId] = useState<NetworkId>("public");
  const [selectedId, setSelectedId] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [amountInput, setAmountInput] = useState({ text: START_AMOUNT.public, typed: false });
  const [activityKey, setActivityKey] = useState(0);
  const [mode, setModeState] = useState<Mode>("lite");

  const [plans, setPlans] = useState<RepeatPlan[]>([]);

  useEffect(() => {
    if (localStorage.getItem(MODE_KEY) === "pro") setModeState("pro");
    setPlans(loadPlans());
  }, []);

  const keepPlans = (change: (current: RepeatPlan[]) => RepeatPlan[]) => setPlans((current) => {
    const next = change(current);
    storePlans(next);
    return next;
  });

  const markets = useMarkets(config.api, networkId === "public");

  const setMode = (next: Mode) => {
    setModeState(next);
    localStorage.setItem(MODE_KEY, next);
  };

  const network = useMemo(() => relayed(NETWORKS[networkId], config.relay), [networkId, config.relay]);
  const catalog = useMemo(() => catalogFor(networkId), [networkId]);
  const wallet = useWallet(network, config.walletConnectId);

  const switchNetwork = (next: NetworkId) => {
    if (next === networkId) return;
    if (wallet.trial && next === "public") wallet.disconnect();
    setNetworkId(next);
    setSelectedId("");
    setSourceId("");
    setAmountInput({ text: START_AMOUNT[next], typed: false });
    wallet.clearNote();
  };

  const announce = (hash: string) => {
    if (config.api) announceActivity(config.api, networkId, hash);
  };

  const logActivity = (hash: string) => {
    if (config.api) reportActivity(config.api, networkId, hash).then((saved) => { if (saved) setActivityKey((key) => key + 1); });
  };

  const startTrial = () => {
    switchNetwork("testnet");
    return wallet.startTrial();
  };

  useEffect(() => {
    if (trialWasOpen()) startTrial();
  }, []);

  const session: Session = {
    config,
    mode,
    setMode,
    markets,
    networkId,
    network,
    testnet: networkId === "testnet",
    catalog,
    switchNetwork,
    selected: catalog.assets.find((asset) => asset.id === selectedId) || catalog.assets[0],
    select: setSelectedId,
    source: catalog.sources.find((item) => item.id === sourceId) || catalog.sources[0],
    pickSource: setSourceId,
    amountText: amountInput.text,
    amount: parseAmount(amountInput.text),
    amountTyped: amountInput.typed,
    setAmountText: (text, typed = false) => setAmountInput({ text, typed }),
    wallet: { ...wallet, startTrial },
    plans: plans.filter((plan) => plan.network === networkId),
    savePlan: (plan) => keepPlans((current) => [...current.filter((other) => other.id !== plan.id), plan]),
    dropPlan: (id) => keepPlans((current) => current.filter((plan) => plan.id !== id)),
    settlePlan: (id) => keepPlans((current) => current.map((plan) => (plan.id === id ? settled(plan, Date.now()) : plan))),
    activityKey,
    announceActivity: announce,
    logActivity
  };

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
