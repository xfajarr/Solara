import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { loadAccount } from "~/lib/stellar/buy";
import { NETWORKS } from "~/lib/stellar/networks";
import type { Account } from "~/lib/stellar/types";
import { useRemote } from "@/hooks/useRemote";
import type { Remote } from "@/hooks/useRemote";
import { createDeviceWallet, markDeviceWalletSaved, readDeviceWallet, removeDeviceWallet, restoreDeviceWallet } from "@/lib/deviceWallet";
import type { DeviceRecord } from "@/lib/deviceWallet";

export type DeviceView = "home" | "receive" | "backup" | "restore" | "remove";

export type DeviceWallet = {
  status: "loading" | "error" | "none" | "unsaved" | "ready";
  address: string | null;
  account: Remote<Account | null>;
  view: DeviceView | null;
  busy: boolean;
  problem: string;
  show: (view: DeviceView | null) => void;
  reload: () => void;
  create: () => Promise<void>;
  restore: (secret: string) => Promise<void>;
  markSaved: () => Promise<void>;
  remove: () => Promise<void>;
};

export function useDeviceWallet(): DeviceWallet {
  const [record, setRecord] = useState<DeviceRecord | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<DeviceView | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const address = record?.address ?? null;
  const account = useRemote(address, (signal) => loadAccount(NETWORKS.public, address as string, signal));
  const { reload: reloadAccount } = account;

  const reload = () => {
    setFailed(false);
    readDeviceWallet().then(setRecord, () => setFailed(true));
  };

  useEffect(reload, []);

  useEffect(() => {
    const watch = AppState.addEventListener("change", (state) => {
      if (state === "active") reloadAccount();
    });
    return () => watch.remove();
  }, [reloadAccount]);

  const show = (next: DeviceView | null) => {
    if (next === null && view === "receive") reloadAccount();
    setProblem("");
    setView(next);
  };

  const attempt = async (change: () => Promise<DeviceRecord | null>, next: DeviceView | null) => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      setRecord(await change());
      setView(next);
    } catch (error) {
      setProblem((error as Error).message + ".");
    } finally {
      setBusy(false);
    }
  };

  return {
    status: record === undefined ? (failed ? "error" : "loading") : record === null ? "none" : record.saved ? "ready" : "unsaved",
    address,
    account,
    view,
    busy,
    problem,
    show,
    reload,
    create: () => attempt(createDeviceWallet, "backup"),
    restore: (secret) => attempt(() => restoreDeviceWallet(secret), "home"),
    markSaved: () => attempt(() => markDeviceWalletSaved(address as string), "receive"),
    remove: () => attempt(() => removeDeviceWallet().then(() => null), null)
  };
}
