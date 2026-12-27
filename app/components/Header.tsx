import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Icon } from "~/components/Icon";
import type { IconName } from "~/components/Icon";
import { ModeSwitch, NetworkSwitch } from "~/components/Switches";
import { WalletMenu } from "~/components/WalletMenu";
import { useSession } from "~/session";
import type { Mode } from "~/session";

export type View = "buy" | "earn" | "holdings";

type Tab = { view: View; to: string; icon: IconName; label: string };

const EARN: Tab = { view: "earn", to: "/app/earn", icon: "leaf", label: "Earn" };
const TABS_BY_MODE: Record<Mode, Tab[]> = {
  lite: [{ view: "buy", to: "/app", icon: "bag", label: "Buy" }, EARN, { view: "holdings", to: "/app/holdings", icon: "holdings", label: "Holdings" }],
  pro: [{ view: "buy", to: "/app", icon: "stocks", label: "Explore" }, EARN, { view: "holdings", to: "/app/holdings", icon: "holdings", label: "Portfolio" }]
};

const PILL_LEAD_MS = 170;

export function Header({ view }: { view: View }) {
  const { mode, wallet } = useSession();
  const TABS = TABS_BY_MODE[mode];
  const current = TABS.findIndex((tab) => tab.view === view);
  const [picked, setPicked] = useState({ from: current, to: current });
  const active = picked.from === current ? picked.to : current;
  const navigate = useNavigate();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const pick = (event: MouseEvent, index: number) => {
    if (index === active || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    document.documentElement.dataset.go = index < active ? "back" : "forward";
    setPicked({ from: current, to: index });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(TABS[index].to), PILL_LEAD_MS);
  };
  return (
    <header className={wallet.address ? "top top--on" : "top"}>
      <a className="logo" href="/" aria-label="Solara home">
        <img className="logo__full" src="/assets/brand/solara-logo-ink.svg" alt="" width={95} height={32} />
        <img className="logo__mark" src="/assets/brand/solara-mark-ink.svg" alt="" width={32} height={32} />
      </a>
      <nav className="seg" aria-label="Sections" data-active={active}>
        {TABS.map((tab, index) => (
          <Link key={tab.view} className="seg__item" to={tab.to} prefetch="render" aria-current={index === active ? "page" : undefined} onClick={(event) => pick(event, index)}><Icon name={tab.icon} size={22} />{tab.label}</Link>
        ))}
      </nav>
      <div className="top__side">
        <ModeSwitch />
        <NetworkSwitch className="net--top" />
        {wallet.address
          ? <WalletMenu address={wallet.address} />
          : <button type="button" className="wallet" onClick={wallet.connect}>Connect</button>}
      </div>
    </header>
  );
}
