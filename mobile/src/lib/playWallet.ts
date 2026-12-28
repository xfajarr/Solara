import AsyncStorage from "@react-native-async-storage/async-storage";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { NETWORKS } from "~/lib/stellar/networks";
import { readSecret, writeSecret } from "@/lib/vault";

const OPEN_KEY = "solara.play-wallet-open";
const TESTNET = NETWORKS.testnet.passphrase;

let keypair: Keypair | null = null;

export async function openPlayWallet(): Promise<string> {
  const saved = await readSecret();
  const opened = saved ? Keypair.fromSecret(saved) : Keypair.random();
  if (!saved) await writeSecret(opened.secret());
  await AsyncStorage.setItem(OPEN_KEY, "yes");
  keypair = opened;
  return opened.publicKey();
}

export async function reopenPlayWallet(): Promise<string | null> {
  if ((await AsyncStorage.getItem(OPEN_KEY)) !== "yes") return null;
  return (await readSecret()) ? openPlayWallet() : null;
}

export async function closePlayWallet(): Promise<void> {
  keypair = null;
  await AsyncStorage.removeItem(OPEN_KEY);
}

export function signWithPlayWallet(xdr: string, address: string, passphrase: string): string {
  if (!keypair || passphrase !== TESTNET || address !== keypair.publicKey()) throw new Error("The play-money wallet only works on testnet");
  const transaction = TransactionBuilder.fromXdr(xdr, TESTNET);
  transaction.sign(keypair);
  return transaction.toXdr();
}
