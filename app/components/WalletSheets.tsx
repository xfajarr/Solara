import { Icon } from "~/components/Icon";
import type { IconName } from "~/components/Icon";
import { Sheet, SheetHead } from "~/components/Sheet";
import type { Wallet, WalletSheet } from "~/hooks/useWallet";
import type { WalletOption } from "~/lib/wallet.client";
import { useSession } from "~/session";

type Picker = Extract<WalletSheet, { kind: "picker" }>;

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5];
const KEYS_PROMISE = "Solara never sees your keys. You approve every order in your wallet.";

function Way({ icon, look, best, title, text, onClick }: { icon: IconName; look: string; best?: boolean; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" className={"way" + (best ? " way--best" : "")} onClick={onClick}>
      <span className={"way__icon way__icon--" + look}><Icon name={icon} size={30} /></span>
      <span className="way__text">{best && <em>Easiest</em>}<strong>{title}</strong><small>{text}</small></span>
      <Icon name="right" size={20} />
    </button>
  );
}

function Options({ wallet }: { wallet: Wallet }) {
  return (
    <>
      <p className="hint hint--lead">Buying on Stellar needs a wallet. It holds your funds, and only you hold its key.</p>
      <Way best icon="play" look="play" title="Try with play money" text="A trial wallet on Stellar testnet. Nothing to install." onClick={wallet.startTrial} />
      <Way icon="wallet" look="wallet" title="Connect my wallet" text="Freighter, LOBSTR, xBull and other Stellar wallets." onClick={wallet.openWallets} />
      <Way icon="plus" look="new" title="Get a wallet" text="New to Stellar? Set one up in three steps." onClick={wallet.showGuide} />
      <p className="hint hint--lock"><Icon name="lock" size={18} /><span>{KEYS_PROMISE}</span></p>
    </>
  );
}

function Guide({ wallet }: { wallet: Wallet }) {
  return (
    <>
      <ol className="steps">
        <li><strong>Pick a wallet</strong><span><a href="https://www.freighter.app" target="_blank" rel="noopener">Freighter</a> is an extension for desktop browsers. <a href="https://xbull.app" target="_blank" rel="noopener">xBull</a> opens in the browser, so it also works on a phone.</span></li>
        <li><strong>Create your account</strong><span>Write the recovery phrase on paper. Whoever has it controls the funds, and nobody can reset it for you.</span></li>
        <li><strong>Add funds, then connect</strong><span>Send USDC or XLM to the wallet, come back here and choose Connect my wallet.</span></li>
      </ol>
      <button className="cta" type="button" onClick={wallet.openWallets}>Connect my wallet</button>
      <button className="refresh refresh--wide" type="button" onClick={wallet.showOptions}>Back</button>
    </>
  );
}

function WalletRow({ option, index, busy, locked, onPick }: { option: WalletOption; index: number; busy: boolean; locked: boolean; onPick: () => void }) {
  const delay = { animationDelay: index * 35 + "ms" };
  const icon = <img className="wallet-icon" src={option.icon} alt="" width={40} height={40} />;
  if (!option.available) {
    return (
      <div className="menu__item menu__item--off menu__item--in" style={delay}>
        {icon}
        <span className="menu__names"><strong>{option.name}</strong><small>Not installed</small></span>
        <a className="mini" href={option.url} target="_blank" rel="noopener">Get it</a>
      </div>
    );
  }
  return (
    <button type="button" disabled={locked} onClick={onPick} className={"menu__item menu__item--in" + (busy ? " is-busy" : "")} style={delay}>
      {icon}
      <span className="menu__names"><strong>{option.name}</strong><small>{busy ? "Approve in your wallet" : "Ready"}</small></span>
      {busy && <span className="spinner" aria-hidden="true" />}
    </button>
  );
}

function PickerSheet({ picker, wallet }: { picker: Picker; wallet: Wallet }) {
  return (
    <Sheet onClose={wallet.closeSheet} labelledBy="wallet-title" className="wallets">
      <SheetHead id="wallet-title" title="Connect a wallet" onClose={wallet.closeSheet} />
      {picker.error && <p className="note note--strong" role="alert">{picker.error}</p>}
      <div className="menu__list">
        {!picker.wallets && (
          <div aria-busy="true">
            <span className="sr-only" role="status">Looking for wallets</span>
            {SKELETON_ROWS.map((row) => (
              <div key={row} className="menu__item menu__item--skeleton" style={{ animationDelay: row * 90 + "ms" }} aria-hidden="true">
                <span className="bone bone--icon" />
                <span className="menu__names"><span className="bone bone--name" /><span className="bone bone--hint" /></span>
              </div>
            ))}
          </div>
        )}
        {picker.wallets && picker.wallets.map((option, index) => (
          <WalletRow key={option.id} option={option} index={index} busy={picker.busy === option.id} locked={picker.busy !== null} onPick={() => wallet.pickWallet(option)} />
        ))}
      </div>
      <p className="hint hint--center">{KEYS_PROMISE}</p>
    </Sheet>
  );
}

export function WalletSheets() {
  const { wallet } = useSession();
  const sheet = wallet.sheet;
  if (!sheet) return null;
  if (sheet.kind === "picker") return <PickerSheet picker={sheet} wallet={wallet} />;
  return (
    <Sheet onClose={wallet.closeSheet} labelledBy="entry-title" className="entry">
      <SheetHead id="entry-title" title={sheet.kind === "guide" ? "Get a wallet" : "How do you want to continue?"} onClose={wallet.closeSheet} />
      {sheet.kind === "guide" ? <Guide wallet={wallet} /> : <Options wallet={wallet} />}
    </Sheet>
  );
}
