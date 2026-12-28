import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { loadMarkets } from "~/lib/markets";
import type { Market } from "~/lib/markets";
import { parseAmount } from "~/lib/stellar/amounts";
import { ASSETS, SOURCES } from "~/lib/stellar/catalog";
import type { Asset, Source } from "~/lib/stellar/types";
import { API_ORIGIN } from "@/config";
import { useRemote } from "@/hooks/useRemote";
import type { Remote } from "@/hooks/useRemote";

export type Mode = "lite" | "pro";

type Session = {
  mode: Mode;
  setMode: (mode: Mode) => void;
  markets: Remote<Map<string, Market>>;
  selected: Asset;
  select: (id: string) => void;
  source: Source;
  pickSource: (id: string) => void;
  amountText: string;
  amount: string | null;
  amountTyped: boolean;
  setAmountText: (text: string, typed?: boolean) => void;
};

const MODE_KEY = "solara.mode";
const START_AMOUNT = "100";

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider above it");
  return session;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode | null>(null);
  const [selectedId, select] = useState(ASSETS[0].id);
  const [sourceId, pickSource] = useState(SOURCES[0].id);
  const [amountInput, setAmountInput] = useState({ text: START_AMOUNT, typed: false });
  const markets = useRemote("markets", (signal) => loadMarkets(API_ORIGIN, signal));

  useEffect(() => {
    AsyncStorage.getItem(MODE_KEY).then((saved) => setModeState(saved === "pro" ? "pro" : "lite"), () => setModeState("lite"));
  }, []);

  if (mode === null) return null;

  const setMode = (next: Mode) => {
    setModeState(next);
    AsyncStorage.setItem(MODE_KEY, next).catch(() => undefined);
  };

  const session: Session = {
    mode,
    setMode,
    markets,
    selected: ASSETS.find((asset) => asset.id === selectedId) ?? ASSETS[0],
    select,
    source: SOURCES.find((source) => source.id === sourceId) ?? SOURCES[0],
    pickSource,
    amountText: amountInput.text,
    amount: parseAmount(amountInput.text),
    amountTyped: amountInput.typed,
    setAmountText: (text, typed = false) => setAmountInput({ text, typed })
  };

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
