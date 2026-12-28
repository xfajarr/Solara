import { useRef, useState } from "react";
import { isSameTransaction } from "~/lib/stellar/buy";
import type { Network } from "~/lib/stellar/types";
import { signWithPlayWallet } from "@/lib/playWallet";

export type Ending<Job> =
  | { step: "review"; job: Job; notice: string }
  | { step: "done"; job: Job; hash: string; received: string | null }
  | { step: "error"; message: string };

export type Stage<Job> = Ending<Job> | { step: "review" | "signing" | "sending"; job: Job; notice?: undefined };

type Sign = (xdr: string) => Promise<string>;
type Request<Job> = { network: Network; address: string | null; perform: (job: Job, address: string, sign: Sign) => Promise<Ending<Job>>; onDone: () => void };

export type Transaction<Job> = { stage: Stage<Job> | null; open: (job: Job) => void; close: () => void; confirm: () => Promise<void> };

const LOST = "The connection dropped after sending. Check your balance before you try again.";

export function useTransaction<Job>({ network, address, perform, onDone }: Request<Job>): Transaction<Job> {
  const [stage, setStage] = useState<Stage<Job> | null>(null);
  const run = useRef(0);

  const show = (next: Stage<Job> | null) => {
    run.current += 1;
    setStage(next);
  };

  const confirm = async () => {
    if (!stage || stage.step !== "review" || !address) return;
    const { job } = stage;
    show({ step: "signing", job });
    const mine = run.current;
    let sent = false;
    const sign: Sign = async (xdr) => {
      if (run.current !== mine) throw new Error("This order was closed");
      const signed = signWithPlayWallet(xdr, address, network.passphrase);
      if (!isSameTransaction(network, xdr, signed)) throw new Error("The signed transaction is not the one shown");
      sent = true;
      setStage({ step: "sending", job });
      return signed;
    };
    const ending = await perform(job, address, sign).catch((error: Error): Ending<Job> => ({ step: "error", message: sent ? LOST : "Nothing was sent. " + error.message + "." }));
    if (run.current !== mine) return;
    setStage(ending);
    if (ending.step === "done") onDone();
  };

  return { stage, open: (job) => show({ step: "review", job }), close: () => show(null), confirm };
}
