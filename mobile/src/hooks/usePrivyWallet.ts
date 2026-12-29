import { isEmbeddedWalletAccount, isUnifiedWallet, useLoginWithEmail, useLoginWithOAuth, usePrivy } from "@privy-io/expo";
import type { User } from "@privy-io/expo";
import { useCreateWallet, useSignRawHash } from "@privy-io/expo/extended-chains";
import { StrKey } from "@stellar/stellar-sdk";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { loadAccount, transactionHash } from "~/lib/stellar/buy";
import { NETWORKS } from "~/lib/stellar/networks";
import type { Account, Network } from "~/lib/stellar/types";
import { PRIVY_READY } from "@/config";
import { useRemote } from "@/hooks/useRemote";
import type { Remote } from "@/hooks/useRemote";
import { attachSignature } from "@/lib/attachSignature";
import { passDeviceLock } from "@/lib/deviceLock";
import { noPrivyWallet } from "@/lib/noPrivyWallet";
import { SIGNED_IN_PATH } from "@/lib/paths";
import { signingProblem } from "@/lib/signingRule";
import type { Intent } from "@/lib/signingRule";

export type PrivyWallet = {
  status: "loading" | "error" | "none" | "ready";
  notice: string | null;
  signedIn: boolean;
  sentTo: string | null;
  address: string | null;
  account: Remote<Account | null>;
  busy: boolean;
  problem: string;
  clearProblem: () => void;
  reload: () => void;
  sendCode: (email: string) => Promise<void>;
  changeEmail: () => void;
  login: (code: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  createWallet: () => Promise<void>;
  logout: () => Promise<void>;
  sign: (network: Network, xdr: string, intent: Intent) => Promise<string>;
};

const stellarWallet = (user: User) => user.linked_accounts.filter(isEmbeddedWalletAccount).filter(isUnifiedWallet).find((wallet) => wallet.chain_type === "stellar");

function stellarAddress(user: User | null): string | null {
  const address = user && stellarWallet(user)?.address;
  return address && StrKey.isValidEd25519PublicKey(address) ? address : null;
}

const orSay = <T>(message: string, work: Promise<T>) => work.catch((): never => { throw new Error(message); });

function useConnectedWallet(): PrivyWallet {
  const { user, isReady, error, logout, refreshUser } = usePrivy();
  const { sendCode, loginWithCode } = useLoginWithEmail();
  const { login: loginWithOAuth } = useLoginWithOAuth();
  const { createWallet } = useCreateWallet();
  const { signRawHash } = useSignRawHash();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const address = stellarAddress(user);
  const account = useRemote(address, (signal) => loadAccount(NETWORKS.public, address as string, signal));
  const { reload: reloadAccount } = account;

  useEffect(() => {
    const watch = AppState.addEventListener("change", (state) => {
      if (state === "active") reloadAccount();
    });
    return () => watch.remove();
  }, [reloadAccount]);

  const attempt = async (change: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      await change();
    } catch (failure) {
      setProblem((failure as Error).message + ".");
    } finally {
      setBusy(false);
    }
  };

  const openWallet = async (known?: User) => {
    const owner = known ?? (await refreshUser()).user;
    const opened = stellarWallet(owner) ? owner : (await createWallet({ chainType: "stellar" })).user;
    if (!stellarAddress(opened)) throw new Error("Privy returned no usable Stellar address");
  };
  const openOrSay = (known?: User) => orSay("Couldn't open your wallet", openWallet(known));

  const sign = async (network: Network, xdr: string, intent: Intent) => {
    if (!address) throw new Error("Sign in first");
    const { passphrase } = network;
    const refusal = signingProblem({ xdr, passphrase, address, intent });
    if (refusal) throw new Error(refusal);
    await passDeviceLock("Confirm this transaction");
    const { signature } = await orSay("The wallet did not sign", signRawHash({ address, chainType: "stellar", hash: `0x${transactionHash(network, xdr)}` }));
    return attachSignature({ xdr, passphrase, address, signature });
  };

  return {
    status: !isReady ? "loading" : address ? "ready" : error && !user ? "error" : "none",
    notice: null,
    signedIn: user !== null,
    sentTo,
    address,
    account,
    busy,
    problem,
    clearProblem: () => setProblem(""),
    reload: () => { refreshUser().catch(() => undefined); },
    sendCode: (email) => attempt(async () => {
      await orSay("Couldn't send the code", sendCode({ email }));
      setSentTo(email);
    }),
    changeEmail: () => {
      setProblem("");
      setSentTo(null);
    },
    login: (code) => attempt(async () => {
      const signed = await orSay("That code didn't work", loginWithCode({ code, email: sentTo ?? undefined }));
      setSentTo(null);
      await openOrSay(signed);
    }),
    loginWithGoogle: () => attempt(async () => {
      const signed = await orSay("Google sign-in didn't finish", loginWithOAuth({ provider: "google", redirectUri: SIGNED_IN_PATH }));
      await openOrSay(signed);
    }),
    createWallet: () => attempt(openOrSay),
    logout: () => attempt(() => orSay("Couldn't sign out", logout())),
    sign
  };
}

const unset = noPrivyWallet("Sign-in is not set up in this build.");

export const usePrivyWallet: () => PrivyWallet = PRIVY_READY ? useConnectedWallet : () => unset;
