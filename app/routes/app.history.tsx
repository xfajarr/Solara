import { useState } from "react";
import { Link } from "react-router";
import { Icon } from "~/components/Icon";
import { Sheet, SheetHead } from "~/components/Sheet";
import { Stage } from "~/components/Stage";
import { useActivity } from "~/hooks/useActivity";
import { useHistory } from "~/hooks/useHistory";
import type { ActivityEntry, Sum } from "~/lib/activity";
import { formatTokens, locale, shortAddress } from "~/lib/format";
import type { HistoryEntry } from "~/lib/history";
import { trimAmount } from "~/lib/stellar/amounts";
import { useSession } from "~/session";

type Row = { entry: HistoryEntry; title: string; venue: string | null };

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

function TransactionSheet({ row, explorer, onClose }: { row: Row; explorer: string; onClose: () => void }) {
  const { entry, title, venue } = row;
  const [copied, setCopied] = useState(false);
  const when = new Intl.DateTimeFormat(locale(), { dateStyle: "long", timeStyle: "short" }).format(entry.at * 1000);
  const copy = () => navigator.clipboard.writeText(entry.hash).then(() => setCopied(true), () => setCopied(false));

  return (
    <Sheet onClose={onClose} labelledBy="transaction-title">
      <SheetHead id="transaction-title" title="Transaction" onClose={onClose} />
      <p className="receipt__title">{title}</p>
      <dl className="facts">
        <div className="fact fact--wide"><dt>When</dt><dd>{when}</dd></div>
        {entry.paid && <div className="fact"><dt>You paid</dt><dd><span className="num">{trimAmount(entry.paid.amount)}</span> {entry.paid.code}</dd></div>}
        {entry.got && <div className="fact"><dt>You got</dt><dd><span className="num">{trimAmount(entry.got.amount)}</span> {entry.got.code}</dd></div>}
        {venue && <div className="fact"><dt>Through</dt><dd>{venue}</dd></div>}
        {entry.other && <div className="fact"><dt>{entry.kind === "received" ? "From" : "To"}</dt><dd>{shortAddress(entry.other)}</dd></div>}
        {entry.fee && <div className="fact"><dt>Network fee</dt><dd><span className="num">{entry.fee}</span> XLM</dd></div>}
        {entry.memo && <div className="fact"><dt>Memo</dt><dd>{entry.memo}</dd></div>}
        <div className="fact fact--wide">
          <dt>Transaction ID</dt>
          <dd><span className="num">{shortAddress(entry.hash)}</span><button className="mini" type="button" onClick={copy}>{copied ? "Copied" : "Copy"}</button></dd>
        </div>
      </dl>
      <a className="cta cta--gap" href={explorer + "/tx/" + entry.hash} target="_blank" rel="noopener">See on explorer<Icon name="out" size={18} /></a>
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
    return { entry, title: known ? solaraTitle(known) : plainTitle(entry), venue: known ? known.venue : null };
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
                <span className={"receipt__mark receipt__mark--" + row.entry.kind}><Icon name={row.entry.kind === "received" ? "down" : row.entry.kind === "sent" ? "out" : "right"} size={18} /></span>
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
