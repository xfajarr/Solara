import { useRef, useState } from "react";
import { fundTestAccount, loadAccount } from "~/lib/stellar/buy";
import type { FaucetResult } from "~/lib/stellar/buy";
import { NETWORKS } from "~/lib/stellar/networks";
import type { Account } from "~/lib/stellar/types";
import { useRemote } from "@/hooks/useRemote";
import type { Remote } from "@/hooks/useRemote";
import { closePlayWallet, openPlayWallet } from "@/lib/playWallet";

export type FaucetState = "idle" | "busy" | FaucetResult;

export type PlayWallet = {
  address: string | null;
  account: Remote<Account | null>;
  starting: "idle" | "busy" | "failed";
  faucet: FaucetState;
  start: () => Promise<void>;
  fund: () => Promise<void>;
  close: () => void;
};

const READ_MS = 15000;

export function usePlayWallet(reopened: string | null): PlayWallet {
  const [address, setAddress] = useState(reopened);
  const [starting, setStarting] = useState<PlayWallet["starting"]>("idle");
  const [faucet, setFaucet] = useState<FaucetState>("idle");
  const opening = useRef(0);
  const account = useRemote(address, (signal) => loadAccount(NETWORKS.testnet, address as string, signal));

  const start = async () => {
    const mine = ++opening.current;
    setStarting("busy");
    try {
      const opened = await openPlayWallet();
      const known = await loadAccount(NETWORKS.testnet, opened, AbortSignal.timeout(READ_MS));
      if (!known && (await fundTestAccount(NETWORKS.testnet, opened)) === "failed") throw new Error("The faucet did not respond");
      if (opening.current !== mine) return;
      setAddress(opened);
      setStarting("idle");
    } catch {
      if (opening.current === mine) setStarting("failed");
    }
  };

  const fund = async () => {
    if (!address) return;
    setFaucet("busy");
    setFaucet(await fundTestAccount(NETWORKS.testnet, address).catch((): FaucetResult => "failed"));
    account.reload();
  };

  const close = () => {
    opening.current += 1;
    setAddress(null);
    setStarting("idle");
    setFaucet("idle");
    closePlayWallet().catch(() => undefined);
  };

  return { address, account, starting, faucet, start, fund, close };
}
