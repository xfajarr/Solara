import { useCallback, useEffect, useState } from "react";
import { NETWORKS } from "~/lib/stellar/networks";
import type { FaucetResult } from "~/lib/stellar/buy";
import type { Account, Network } from "~/lib/stellar/types";
import type { WalletOption } from "~/lib/wallet.client";

export type WalletSheet =
  | { kind: "options" }
  | { kind: "guide" }
  | { kind: "picker"; wallets: WalletOption[] | null; busy: string | null; error: string };

type PickerPatch = Partial<Omit<Extract<WalletSheet, { kind: "picker" }>, "kind">>;

const WARM_UP_MS = 1500;
const SESSION_KEY = "solara.wallet";
const ADDRESS = /^G[A-Z2-7]{55}$/;

type Saved = { id: string; address: string };

function savedWallet(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as Partial<Saved> | null;
    return saved && typeof saved.id === "string" && typeof saved.address === "string" && ADDRESS.test(saved.address) ? { id: saved.id, address: saved.address } : null;
  } catch {
    return null;
  }
}

export const trialWasOpen = () => sessionStorage.getItem(SESSION_KEY) === "trial";

function forget() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

const loadWallet = () => import("~/lib/wallet.client");
const loadBuy = () => import("~/lib/stellar/buy");

export function useWallet(network: Network, walletConnectId: string | null) {
  const [address, setAddress] = useState<string | null>(null);
  const [trial, setTrial] = useState(false);
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [reloadKey, setReloadKey] = useState(0);
  const [note, setNote] = useState("");
  const [sheet, setSheet] = useState<WalletSheet | null>(null);

  useEffect(() => {
    const saved = savedWallet();
    if (saved) {
      setAddress(saved.address);
      loadWallet().then((wallet) => wallet.resume(saved.id, network.passphrase, walletConnectId)).catch(() => {
        forget();
        setAddress(null);
      });
      return;
    }
    const warmUp = setTimeout(() => { loadWallet().catch(() => undefined); }, WARM_UP_MS);
    return () => clearTimeout(warmUp);
  }, []);

  useEffect(() => {
    if (!address) {
      setAccount(undefined);
      return;
    }
    let cancelled = false;
    loadBuy()
      .then((buy) => buy.loadAccount(network, address))
      .then((found) => { if (!cancelled) setAccount(found); })
      .catch(() => { if (!cancelled) setAccount(undefined); });
    return () => { cancelled = true; };
  }, [address, network, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const updatePicker = (patch: PickerPatch) => setSheet((current) => (current && current.kind === "picker" ? { ...current, ...patch } : current));

  const connect = () => {
    setNote("");
    setSheet({ kind: "options" });
  };

  const openWallets = async () => {
    setSheet({ kind: "picker", wallets: null, busy: null, error: "" });
    try {
      const wallet = await loadWallet();
      updatePicker({ wallets: await wallet.listWallets(network.passphrase, walletConnectId) });
    } catch (error) {
      updatePicker({ wallets: [], error: "Could not load the wallet list. Close this and try again." });
    }
  };

  const pickWallet = async (option: WalletOption) => {
    const wallets = sheet && sheet.kind === "picker" ? sheet.wallets : null;
    if (option.ownWindow) setSheet(null);
    else updatePicker({ busy: option.id, error: "" });
    try {
      const wallet = await loadWallet();
      const connected = await wallet.connectWith(option.id, network.passphrase);
      forget();
      localStorage.setItem(SESSION_KEY, JSON.stringify({ id: option.id, address: connected }));
      setAddress(connected);
      setTrial(false);
      setSheet(null);
    } catch (error) {
      const message = (error as { message?: string }).message || "";
      const failed = { busy: null, error: option.name + " did not connect" + (message ? ": " + message : "") + "." };
      if (option.ownWindow) setSheet({ kind: "picker", wallets, ...failed });
      else updatePicker(failed);
    }
  };

  const disconnect = async () => {
    const wallet = await loadWallet();
    await wallet.disconnect();
    forget();
    setAddress(null);
    setTrial(false);
  };

  const startTrial = async () => {
    setSheet(null);
    setNote("Setting up a play-money wallet…");
    try {
      const [wallet, buy] = await Promise.all([loadWallet(), loadBuy()]);
      const trialAddress = wallet.startTrial();
      if (!(await buy.loadAccount(NETWORKS.testnet, trialAddress)) && (await buy.fundTestAccount(NETWORKS.testnet, trialAddress)) !== "funded") throw new Error("faucet");
      forget();
      sessionStorage.setItem(SESSION_KEY, "trial");
      setTrial(true);
      setAddress(trialAddress);
      reload();
      setNote("");
    } catch (error) {
      setNote("The testnet faucet did not respond. Try again in a moment.");
    }
  };

  const fund = async (): Promise<FaucetResult> => {
    if (!address) return "failed";
    setNote("Asking the testnet faucet for XLM…");
    const result = await loadBuy().then((buy) => buy.fundTestAccount(network, address)).catch((): FaucetResult => "failed");
    setNote(result === "failed" ? "The faucet did not respond. Try again in a moment." : "");
    reload();
    return result;
  };

  return {
    address,
    trial,
    account: address ? account : undefined,
    note,
    sheet,
    connect,
    showOptions: () => setSheet({ kind: "options" }),
    showGuide: () => setSheet({ kind: "guide" }),
    closeSheet: () => setSheet(null),
    clearNote: () => setNote(""),
    openWallets,
    pickWallet,
    disconnect,
    startTrial,
    fund,
    reload
  };
}

export type Wallet = ReturnType<typeof useWallet>;
