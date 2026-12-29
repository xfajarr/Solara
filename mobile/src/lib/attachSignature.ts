import { Buffer } from "buffer";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";

const SIGNATURE = /^0x[0-9a-f]{128}$/i;

type Request = { xdr: string; passphrase: string; address: string; signature: string };

export function attachSignature({ xdr, passphrase, address, signature }: Request): string {
  const transaction = TransactionBuilder.fromXdr(xdr, passphrase);
  const bytes = Buffer.from(signature.slice(2), "hex");
  if (!SIGNATURE.test(signature) || !Keypair.fromPublicKey(address).verify(transaction.hash(), bytes)) throw new Error("The wallet returned a signature that does not match");
  transaction.addSignature(address, bytes.toString("base64"));
  return transaction.toXdr();
}
