import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Icon } from "~/components/Icon";
import { shortAddress } from "~/lib/format";
import { useSession } from "~/session";

const COPY_LABEL = "Copy address";

export function WalletMenu({ address }: { address: string }) {
  const { wallet } = useSession();
  const [open, setOpen] = useState(false);
  const [copyLabel, setCopyLabel] = useState(COPY_LABEL);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    setCopyLabel(COPY_LABEL);
    setOpen((shown) => !shown);
  };

  const copy = () => navigator.clipboard.writeText(address).then(() => setCopyLabel("Copied"), () => setCopyLabel("Couldn't copy"));

  return (
    <div className="acct" ref={root}>
      <button ref={trigger} type="button" className={"wallet wallet--on" + (wallet.trial ? " wallet--play" : "")} aria-expanded={open} aria-controls="wallet-menu" onClick={toggle}>
        {wallet.trial ? "Play wallet" : shortAddress(address)}
        <Icon name="down" size={14} />
      </button>
      {open && (
        <div className="acct__menu" id="wallet-menu">
          <button type="button" className="acct__item" onClick={copy}>
            <Icon name="copy" size={20} />
            <span role="status">{copyLabel}</span>
            <small>{shortAddress(address)}</small>
          </button>
          <Link className="acct__item" to="/app/history" onClick={() => setOpen(false)}>
            <Icon name="clock" size={20} />
            History
          </Link>
          <button type="button" className="acct__item acct__item--out" onClick={wallet.disconnect}>
            <Icon name="leave" size={20} />
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
