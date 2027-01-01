import { Link } from "react-router";
import { Coin, SourceCoin, UnknownCoin } from "~/components/Coin";
import { FaucetBanner } from "~/components/FaucetBanner";
import { Icon } from "~/components/Icon";
import { PlanBanner } from "~/components/PlanBanner";
import { Portfolio } from "~/components/Portfolio";
import { Stage } from "~/components/Stage";
import { capitalized, formatTokens, locale } from "~/lib/format";
import type { Account, Catalog } from "~/lib/stellar/types";
import { useSession } from "~/session";

function holdingsOf(account: Account | null | undefined, catalog: Catalog) {
  return (account ? account.balances : [])
    .filter((line) => line.asset_type === "native" || line.asset_code)
    .map((line) => {
      const code = line.asset_type === "native" ? "XLM" : (line.asset_code as string);
      const issuer = line.asset_issuer || null;
      return {
        key: code + ":" + (issuer || ""),
        code,
        issuer,
        amount: Number(line.balance),
        asset: catalog.assets.find((item) => item.code === code && item.issuer === issuer),
        source: catalog.sources.find((item) => item.code === code && item.issuer === issuer)
      };
    })
    .filter((line) => line.amount > 0 || line.code === "XLM")
    .sort((a, b) => Number(Boolean(b.asset || b.source)) - Number(Boolean(a.asset || a.source)));
}

function statusText(connected: boolean, account: Account | null | undefined) {
  if (!connected) return "Connect a wallet to see what you hold on Stellar.";
  if (account === undefined) return "Loading your balances…";
  if (account === null) return "This wallet has no funds on this network yet.";
  return "";
}

export default function Holdings() {
  const { catalog, wallet, mode, plans, dropPlan } = useSession();
  const connected = Boolean(wallet.address);
  const lines = holdingsOf(wallet.account, catalog);
  const status = statusText(connected, wallet.account);

  return (
    <Stage labelledBy="holdings-title">
      <FaucetBanner />
      <PlanBanner />
      {mode === "pro" && <Portfolio holdings={lines} />}
      {mode === "lite" && <h1 className="title" id="holdings-title">What you hold</h1>}
      {mode === "lite" && <Portfolio holdings={lines} brief />}
      {mode === "lite" && status && <p className="hint" role="status">{status}</p>}
      {mode === "lite" && !connected && <button className="cta cta--gap" type="button" onClick={wallet.connect}>Connect wallet</button>}
      {mode === "lite" && lines.length > 0 && (
        <ul className="list list--gap">
          {lines.map((line) => (
            <li key={line.key} className="option">
              {line.source ? <SourceCoin source={line.source} /> : line.asset ? <Coin asset={line.asset} /> : <UnknownCoin code={line.code} />}
              <span className="option__names"><strong>{line.source ? line.source.label : line.asset ? capitalized(line.asset.want) : line.code}</strong><small>{line.code}</small></span>
              <span className="option__value">{formatTokens(line.amount, null, locale()).text}</span>
            </li>
          ))}
        </ul>
      )}
      {plans.length > 0 && (
        <>
          <h2 className="subhead">Repeating buys</h2>
          <ul className="list">
            {plans.map((plan) => {
              const asset = catalog.assets.find((listed) => listed.id === plan.asset);
              const source = catalog.sources.find((listed) => listed.id === plan.source);
              if (!asset || !source) return null;
              return (
                <li key={plan.id} className="option">
                  <Coin asset={asset} />
                  <span className="option__names">
                    <strong>{capitalized(asset.want)}</strong>
                    <small>{plan.amount} {source.code} every {plan.every}, next on {new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short" }).format(plan.next)}</small>
                  </span>
                  <button className="mini" type="button" onClick={() => dropPlan(plan.id)}>Stop</button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {connected && (
        <ul className="list list--gap">
          <li>
            <Link className="option option--row" to="/app/history">
              <span className="receipt__mark"><Icon name="clock" size={18} /></span>
              <span className="option__names"><strong>History</strong><small>Every buy, deposit and payment</small></span>
              <Icon name="right" size={16} />
            </Link>
          </li>
        </ul>
      )}
    </Stage>
  );
}
