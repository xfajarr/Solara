import { useState } from "react";
import { Link } from "react-router";
import { Coin, SourceCoin, UnknownCoin } from "~/components/Coin";
import { Icon } from "~/components/Icon";
import type { IconName } from "~/components/Icon";
import { Sheet, SheetHead } from "~/components/Sheet";
import { Stage } from "~/components/Stage";
import { useActivity } from "~/hooks/useActivity";
import { useHistory } from "~/hooks/useHistory";
import type { ActivityEntry, Sum } from "~/lib/activity";
import { formatTokens, locale, shortAddress } from "~/lib/format";
import type { HistoryEntry } from "~/lib/history";
import { useSession } from "~/session";

type Look = { label: string; icon: IconName };
type Row = { entry: HistoryEntry; title: string; venue: string | null; look: Look };

const STOCK_VENUE = "SODAX";

const sumText = (sum: Sum) => formatTokens(Number(sum.amount), null, locale()).text + " " + sum.code;

function solaraTitle({ kind, paid, got }: ActivityEntry): string {
  if (kind === "deposit") return "Deposited " + (paid ? sumText(paid) : "");
  if (kind === "withdraw") return "Withdrew " + (got ? sumText(got) : "");
  return got ? "Bought " + sumText(got) + (paid ? " for " + sumText(paid) : "") : "Ordered stock for " + (paid ? sumText(paid) : "");
}

function plainTitle({ kind, paid, got }: HistoryEntry): string {
  if (kind === "swap" && paid && got) return "Swapped " + sumText(paid) + " for " + sumText(got);
  if (kind === "sent" && paid) return "Sent " + sumText(paid);
  if (kind === "received" && got) return "Received " + sumText(got);
  return "Contract call";
}

function lookOf(entry: HistoryEntry, known: ActivityEntry | undefined): Look {
  if (known && known.kind === "deposit") return { label: "Deposit", icon: "leaf" };
  if (known && known.kind === "withdraw") return { label: "Withdrawal", icon: "wallet" };
  if (known) return known.got ? { label: "Buy", icon: "bag" } : { label: "Stock order", icon: "stocks" };
  if (entry.kind === "swap") return { label: "Swap", icon: "bag" };
  if (entry.kind === "sent") return { label: "Sent", icon: "out" };
  if (entry.kind === "received") return { label: "Received", icon: "arrowDown" };
  return { label: "Contract call", icon: "shield" };
}

function SumLine({ sum }: { sum: Sum }) {
  const { catalog } = useSession();
  const source = catalog.sources.find((item) => item.code === sum.code && item.issuer === sum.issuer);
  const asset = catalog.assets.find((item) => item.code === sum.code && item.issuer === sum.issuer);
  return (
    <p className="order__big receipt__sum">
      {source ? <SourceCoin source={source} /> : asset ? <Coin asset={asset} /> : <UnknownCoin code={sum.code} />}
      <span>{new Intl.NumberFormat(locale(), { maximumFractionDigits: 7 }).format(Number(sum.amount))} {sum.code}</span>
    </p>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return <button className="mini" type="button" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Copied" : "Copy"}</button>;
}

function TransactionSheet({ row, explorer, onClose }: { row: Row; explorer: string; onClose: () => void }) {
  const { entry, venue, look } = row;
  const when = new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(entry.at * 1000);
  const awaited = venue === STOCK_VENUE && !entry.got;
  const otherLabel = !entry.other ? "" : entry.other.startsWith("C") ? "Contract" : entry.kind === "received" ? "From" : "To";

  return (
    <Sheet onClose={onClose} labelledBy="transaction-title">
      <SheetHead id="transaction-title" title={look.label} onClose={onClose} />
      <p className="receipt__status"><span className="trust"><Icon name="verified" size={18} />Completed</span><span>{when}</span></p>
      {(entry.paid || entry.got) && (
        <div className="order">
          {entry.paid && <p className="order__label">You paid</p>}
          {entry.paid && <SumLine sum={entry.paid} />}
          {entry.paid && (entry.got || awaited) && <p className="order__arrow"><span><Icon name="arrowDown" size={18} /></span></p>}
          {entry.got && <p className="order__label">You got</p>}
          {entry.got && <SumLine sum={entry.got} />}
          {awaited && <p className="order__label">You get</p>}
          {awaited && <p className="receipt__wait">The stock token. SODAX sends it in a separate payment, listed here as Received.</p>}
        </div>
      )}
      <ul className="receipt">
        {venue && <li><Icon name="verified" size={20} /><span>Through</span><strong>{venue}</strong></li>}
        {entry.other && <li><Icon name="wallet" size={20} /><span>{otherLabel}</span><strong><span className="num">{shortAddress(entry.other)}</span><CopyButton text={entry.other} /></strong></li>}
        {entry.fee && <li><Icon name="fee" size={20} /><span>Network fee</span><strong><span className="num">{entry.fee}</span> XLM</strong></li>}
        {entry.memo && <li><Icon name="lock" size={20} /><span>Memo</span><strong>{entry.memo}</strong></li>}
        <li><Icon name="copy" size={20} /><span>Transaction ID</span><strong><span className="num">{shortAddress(entry.hash)}</span><CopyButton text={entry.hash} /></strong></li>
      </ul>
      <a className="cta" href={explorer + "/tx/" + entry.hash} target="_blank" rel="noopener">See on explorer<Icon name="out" size={18} /></a>
    </Sheet>
  );
}

export default function HistoryPage() {
  const { config, network, networkId, wallet, activityKey } = useSession();
  const history = useHistory({ horizon: network.horizon, address: wallet.address, refreshKey: activityKey });
  const activity = useActivity({ api: config.api, network: networkId, wallet: wallet.address, refreshKey: activityKey });
  const [openId, setOpenId] = useState<string | null>(null);
  const day = new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  const rows: Row[] = history.entries.map((entry) => {
    const known = activity.find((done) => done.hash === entry.hash);
    return { entry, title: known ? solaraTitle(known) : plainTitle(entry), venue: known ? known.venue : null, look: lookOf(entry, known) };
  });
  const open = rows.find((row) => row.entry.id === openId);

  return (
    <Stage labelledBy="history-title">
      <Link className="mini mini--back" to="/app/holdings"><Icon name="back" size={16} />Holdings</Link>
      <h1 className="title" id="history-title">History</h1>
      {!wallet.address && (
        <>
          <p className="hint">Connect a wallet to see its payments, buys and deposits.</p>
          <button className="cta cta--gap" type="button" onClick={wallet.connect}>Connect wallet</button>
        </>
      )}
      {wallet.address && history.status === "loading" && <p className="hint" role="status">Loading your history…</p>}
      {wallet.address && history.status === "error" && <p className="hint" role="status">Couldn't load your history. Reload the page to try again.</p>}
      {wallet.address && history.status === "ready" && !rows.length && <p className="hint" role="status">Nothing yet. Buys, deposits and payments show up here.</p>}
      {rows.length > 0 && (
        <ul className="list list--gap">
          {rows.map((row) => (
            <li key={row.entry.id}>
              <button className="option option--row" type="button" aria-haspopup="dialog" onClick={() => setOpenId(row.entry.id)}>
                <span className={"receipt__mark receipt__mark--" + row.entry.kind}><Icon name={row.look.icon} size={18} /></span>
                <span className="option__names"><strong>{row.title}</strong><small>{[row.venue, day.format(row.entry.at * 1000)].filter(Boolean).join(", ")}</small></span>
                <Icon name="right" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <TransactionSheet row={open} explorer={network.explorer} onClose={() => setOpenId(null)} />}
    </Stage>
  );
}
