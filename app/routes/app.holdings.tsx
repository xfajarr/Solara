import { Coin, SourceCoin, UnknownCoin } from "~/components/Coin";
import { FaucetBanner } from "~/components/FaucetBanner";
import { Icon } from "~/components/Icon";
import { PlanBanner } from "~/components/PlanBanner";
import { Portfolio } from "~/components/Portfolio";
import { Stage } from "~/components/Stage";
import { useActivity } from "~/hooks/useActivity";
import type { ActivityEntry, Sum } from "~/lib/activity";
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

const sumText = (sum: Sum) => formatTokens(Number(sum.amount), null, locale()).text + " " + sum.code;

function actionText({ kind, paid, got }: ActivityEntry): string {
  if (kind === "deposit") return "Deposited " + (paid ? sumText(paid) : "");
  if (kind === "withdraw") return "Withdrew " + (got ? sumText(got) : "");
  return got ? "Bought " + sumText(got) + (paid ? " for " + sumText(paid) : "") : "Ordered stock for " + (paid ? sumText(paid) : "");
}

export default function Holdings() {
  const { config, catalog, network, networkId, wallet, activityKey, mode, plans, dropPlan } = useSession();
  const activity = useActivity({ api: config.api, network: networkId, wallet: wallet.address, refreshKey: activityKey });
  const day = new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const connected = Boolean(wallet.address);
  const lines = holdingsOf(wallet.account, catalog);
  const status = statusText(connected, wallet.account);

  return (
    <Stage labelledBy="holdings-title">
      <FaucetBanner />
      <PlanBanner />
      {mode === "pro" && <Portfolio holdings={lines} />}
      {mode === "lite" && <h1 className="title" id="holdings-title">What you hold</h1>}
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
      {activity.length > 0 && (
        <>
          <h2 className="subhead">What you did in Solara</h2>
          <ul className="list">
            {activity.map((entry) => (
              <li key={entry.hash}>
                <a className="option" href={network.explorer + "/tx/" + entry.hash} target="_blank" rel="noopener">
                  <span className="option__names"><strong>{actionText(entry)}</strong><small>{entry.venue}, {day.format(entry.at * 1000)}</small></span>
                  <Icon name="out" size={18} />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </Stage>
  );
}
