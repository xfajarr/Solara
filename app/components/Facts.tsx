import { useEffect, useState } from "react";
import type { IssuerPrice } from "~/lib/bonds.server";
import { formatMoney, locale } from "~/lib/format";
import type { Asset, Network, SwapRoute } from "~/lib/stellar/types";

type IssuerFacts = { holders: string; controls: string[] | null };
type AssetRecord = { accounts: { authorized: number }; flags: Record<string, boolean> };
type FactsProps = { asset: Asset; network: Network; route: SwapRoute | null; each: string | null; issuerPrice?: IssuerPrice };

const TIMEOUT_MS = 12000;

function controlsOf(flags: Record<string, boolean>): string[] {
  const powers = [];
  if (flags.auth_required) powers.push("Approve each holder");
  if (flags.auth_revocable) powers.push("Freeze balances");
  if (flags.auth_clawback_enabled) powers.push("Take tokens back");
  return powers;
}

function useIssuerFacts(asset: Asset, horizon: string): IssuerFacts | null {
  const [facts, setFacts] = useState<IssuerFacts | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFacts(null);
    fetch(horizon + "/assets?asset_code=" + asset.code + "&asset_issuer=" + asset.issuer, { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then((response) => response.json() as Promise<{ _embedded: { records: AssetRecord[] } }>)
      .then((data) => {
        const record = data._embedded.records[0];
        if (!cancelled) setFacts({ holders: new Intl.NumberFormat(locale()).format(record.accounts.authorized) + " wallets", controls: controlsOf(record.flags) });
      })
      .catch(() => { if (!cancelled) setFacts({ holders: "—", controls: null }); });
    return () => { cancelled = true; };
  }, [asset.code, asset.issuer, horizon]);

  return facts;
}

export function Facts({ asset, network, route, each, issuerPrice }: FactsProps) {
  const facts = useIssuerFacts(asset, network.horizon);
  const [copied, setCopied] = useState(false);
  const copyIssuer = () => navigator.clipboard.writeText(asset.issuer).then(() => setCopied(true), () => setCopied(false));

  return (
    <dl className="facts">
      <div className="fact fact--wide"><dt>Token</dt><dd>{asset.name} ({asset.code})</dd></div>
      {route && each && <div className="fact"><dt>Price each</dt><dd>{each}</dd></div>}
      {issuerPrice && <div className="fact"><dt>Issuer's value</dt><dd>{formatMoney(issuerPrice.price, issuerPrice.currency, locale())}</dd></div>}
      {route && <div className="fact"><dt>Exact amount</dt><dd><span className="num">{route.raw}</span></dd></div>}
      {route && <div className="fact"><dt>Bought through</dt><dd>{route.hops.length ? route.hops.join(", then ") : "The Stellar exchange, in one swap"}</dd></div>}
      <div className="fact"><dt>Held by</dt><dd>{facts ? facts.holders : "…"}</dd></div>
      <div className="fact">
        <dt>The issuer can</dt>
        <dd>
          {!facts ? "…" : !facts.controls ? "Could not load this." : !facts.controls.length ? <span className="power power--none">Nothing: no freeze, approval or take-back</span> : facts.controls.map((power) => <span key={power} className="power">{power}</span>)}
        </dd>
      </div>
      <div className="fact fact--wide">
        <dt>Issuer account</dt>
        <dd>
          <code className="num">{asset.issuer.slice(0, 5)}…{asset.issuer.slice(-5)}</code>
          <button className="mini" type="button" onClick={copyIssuer}>{copied ? "Copied" : "Copy"}</button>
          <a className="mini" href={network.explorer + "/asset/" + asset.code + "-" + asset.issuer} target="_blank" rel="noopener">See on explorer</a>
        </dd>
      </div>
    </dl>
  );
}
