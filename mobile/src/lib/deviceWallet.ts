import { Keypair, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { passDeviceLock } from "@/lib/deviceLock";
import { clearDeviceVault, readDeviceRecord, readDeviceSecret, writeDeviceRecord, writeDeviceSecret } from "@/lib/deviceVault";
import { assertSecureRandom } from "@/lib/secureRandom";
import { signingProblem } from "@/lib/signingRule";
import type { Intent } from "@/lib/signingRule";

export type DeviceRecord = { address: string; saved: boolean };

export async function readDeviceWallet(): Promise<DeviceRecord | null> {
  const text = await readDeviceRecord();
  if (text === null) return null;
  const record = JSON.parse(text) as DeviceRecord;
  if (!StrKey.isValidEd25519PublicKey(record.address)) throw new Error("The wallet on this phone could not be read");
  return { address: record.address, saved: record.saved === true };
}

async function keep(keypair: Keypair, saved: boolean): Promise<DeviceRecord> {
  if (await readDeviceRecord()) throw new Error("This phone already has a wallet");
  const record = { address: keypair.publicKey(), saved };
  await writeDeviceSecret(keypair.secret());
  await writeDeviceRecord(JSON.stringify(record));
  return record;
}

export async function createDeviceWallet(): Promise<DeviceRecord> {
  assertSecureRandom();
  return keep(Keypair.random(), false);
}

export async function restoreDeviceWallet(typed: string): Promise<DeviceRecord> {
  const secret = typed.replace(/\s+/g, "");
  if (!StrKey.isValidEd25519SecretSeed(secret)) throw new Error("That is not a Stellar secret key");
  return keep(Keypair.fromSecret(secret), true);
}

export async function markDeviceWalletSaved(address: string): Promise<DeviceRecord> {
  const record = { address, saved: true };
  await writeDeviceRecord(JSON.stringify(record));
  return record;
}

async function readKey(address: string): Promise<Keypair> {
  const secret = await readDeviceSecret();
  const keypair = secret && StrKey.isValidEd25519SecretSeed(secret) ? Keypair.fromSecret(secret) : null;
  if (!keypair || keypair.publicKey() !== address) throw new Error("The key for this wallet is not on this phone");
  return keypair;
}

export async function revealDeviceSecret(address: string): Promise<string> {
  await passDeviceLock("Show your secret key");
  return (await readKey(address)).secret();
}

export async function removeDeviceWallet(): Promise<void> {
  await passDeviceLock("Remove this wallet");
  await clearDeviceVault();
}

export async function signWithDeviceWallet(xdr: string, passphrase: string, intent: Intent): Promise<string> {
  const record = await readDeviceWallet();
  if (!record || !record.saved) throw new Error("Save your key first");
  const problem = signingProblem({ xdr, passphrase, address: record.address, intent });
  if (problem) throw new Error(problem);
  await passDeviceLock("Confirm this transaction");
  const transaction = TransactionBuilder.fromXdr(xdr, passphrase);
  transaction.sign(await readKey(record.address));
  return transaction.toXdr();
}
