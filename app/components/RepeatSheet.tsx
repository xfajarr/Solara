import { useState } from "react";
import { Coin } from "~/components/Coin";
import { assetPath } from "~/components/Explore";
import { Sheet, SheetHead } from "~/components/Sheet";
import { locale } from "~/lib/format";
import { after, calendarLink } from "~/lib/plans";
import type { Every, RepeatPlan } from "~/lib/plans";
import type { Asset } from "~/lib/stellar/types";
import { useSession } from "~/session";

const EVERY: Every[] = ["week", "month"];

export function RepeatSheet({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const { networkId, source, amount, plans, savePlan, dropPlan } = useSession();
  const existing = plans.find((plan) => plan.asset === asset.id);
  const [every, setEvery] = useState<Every>(existing ? existing.every : "week");
  const sum = amount || (existing ? existing.amount : "");
  const plan: RepeatPlan = { id: existing ? existing.id : crypto.randomUUID(), network: networkId, asset: asset.id, source: source.id, amount: sum, every, next: after(Date.now(), every) };
  const day = new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long" }).format(plan.next);

  return (
    <Sheet onClose={onClose} labelledBy="repeat-title" className="review">
      <SheetHead id="repeat-title" title="Repeat this buy" onClose={onClose} />
      <div className="ask ask--sheet">
        <p className="ask__line"><span className="ask__word">Buy</span><span>{sum} {source.code}</span><span className="ask__word">of</span><span className="repeat__asset"><Coin asset={asset} />{asset.code}</span></p>
        <p className="ask__line">
          <span className="ask__word">every</span>
          <span className="chips" role="group" aria-label="How often">
            {EVERY.map((option) => <button key={option} type="button" className="chip" aria-pressed={option === every} onClick={() => setEvery(option)}>{option}</button>)}
          </span>
        </p>
        <p className="ask__line"><span className="ask__word">next on</span><span>{day}</span></p>
      </div>
      <button className="cta" type="button" disabled={!sum} onClick={() => { savePlan(plan); onClose(); }}>{existing ? "Save" : "Remind me every " + every}</button>
      {existing && <button className="ghost" type="button" onClick={() => { dropPlan(existing.id); onClose(); }}>Stop repeating</button>}
      <a className="link" href={calendarLink(plan, "Buy " + sum + " " + source.code + " of " + asset.code + " on Solara", location.origin + assetPath(asset))} download={"solara-" + asset.code.toLowerCase() + ".ics"}>Add to my calendar</a>
      <p className="hint hint--center">Solara cannot take money from your wallet. When a buy is due it shows at the top of the app, and you confirm it in your wallet. Saved in this browser only.</p>
    </Sheet>
  );
}
