import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { NETWORKS } from "~/lib/stellar/networks";

export type WalletOption = { id: string; name: string; icon: string; url: string; available: boolean; ownWindow: boolean };

const TRIAL_KEY = "solara-trial-wallet";
const TESTNET = NETWORKS.testnet.passphrase;
const WALLET_CONNECT = "wallet_connect";
const WALLET_CONNECT_WAIT = { tries: 20, everyMs: 200 };

let starting: Promise<void> | null = null;
let resuming: Promise<void> | null = null;
let trial: Keypair | null = null;

async function init(passphrase: string, walletConnectId: string | null) {
  const modules = defaultModules();
  if (walletConnectId) {
    const { WalletConnectModule } = await import("@creit.tech/stellar-wallets-kit/modules/wallet-connect");
    const walletConnect = new WalletConnectModule({
      projectId: walletConnectId,
      metadata: { name: "Solara", description: "Buy real-world assets on Stellar from your own wallet.", url: location.origin, icons: [location.origin + "/assets/brand/solara-app-icon.svg"] }
    });
    modules.push(walletConnect);
    for (let tries = 0; tries < WALLET_CONNECT_WAIT.tries && !(await walletConnect.isAvailable()); tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, WALLET_CONNECT_WAIT.everyMs));
    }
  }
  StellarWalletsKit.init({ modules, network: passphrase as never });
}

async function start(passphrase: string, walletConnectId: string | null = null) {
  starting ??= init(passphrase, walletConnectId).catch((error) => {
    starting = null;
    throw error;
  });
  await starting;
  StellarWalletsKit.setNetwork(passphrase as never);
}

export function startTrial(): string {
  const saved = sessionStorage.getItem(TRIAL_KEY);
  trial = saved ? Keypair.fromSecret(saved) : Keypair.random();
  sessionStorage.setItem(TRIAL_KEY, trial.secret());
  return trial.publicKey();
}

export async function listWallets(passphrase: string, walletConnectId: string | null): Promise<WalletOption[]> {
  await start(passphrase, walletConnectId);
  const wallets = await StellarWalletsKit.refreshSupportedWallets();
  return wallets
    .map((wallet) => ({ id: wallet.id, name: wallet.name, icon: wallet.icon, url: wallet.url, available: wallet.isAvailable, ownWindow: wallet.id === WALLET_CONNECT }))
    .sort((a, b) => Number(b.available) - Number(a.available));
}

export async function connectWith(id: string, passphrase: string): Promise<string> {
  await start(passphrase);
  trial = null;
  StellarWalletsKit.setWallet(id);
  const { address } = await StellarWalletsKit.fetchAddress();
  return address;
}

export function resume(id: string, passphrase: string, walletConnectId: string | null): Promise<void> {
  resuming = start(passphrase, walletConnectId).then(() => {
    trial = null;
    StellarWalletsKit.setWallet(id);
  });
  return resuming;
}

export async function walletPassphrase(): Promise<string | null> {
  if (trial) return TESTNET;
  try {
    const { networkPassphrase } = await StellarWalletsKit.getNetwork();
    return networkPassphrase;
  } catch (error) {
    return null;
  }
}

export async function sign(xdr: string, address: string, passphrase: string): Promise<string> {
  if (trial) {
    if (passphrase !== TESTNET || address !== trial.publicKey()) throw new Error("The play-money wallet only works on testnet");
    const transaction = TransactionBuilder.fromXdr(xdr, TESTNET);
    transaction.sign(trial);
    return transaction.toXdr();
  }
  await resuming;
  await start(passphrase);
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, { address, networkPassphrase: passphrase });
  return signedTxXdr;
}

export async function disconnect(): Promise<void> {
  if (trial) {
    trial = null;
    return;
  }
  if (!starting) return;
  await starting;
  await StellarWalletsKit.disconnect();
}
