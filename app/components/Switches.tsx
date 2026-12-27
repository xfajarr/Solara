import { useSession } from "~/session";

export function NetworkSwitch({ className = "" }: { className?: string }) {
  const { testnet, switchNetwork } = useSession();
  return (
    <div className={"net " + className} role="group" aria-label="Network" data-active={testnet ? 1 : 0}>
      <button type="button" className="net__item" aria-pressed={!testnet} onClick={() => switchNetwork("public")}>Mainnet</button>
      <button type="button" className="net__item" aria-pressed={testnet} onClick={() => switchNetwork("testnet")}>Testnet</button>
    </div>
  );
}

export function ModeSwitch() {
  const { mode, setMode } = useSession();
  return (
    <div className="net net--mode" role="group" aria-label="Mode" data-active={mode === "pro" ? 1 : 0}>
      <button type="button" className="net__item" aria-pressed={mode === "lite"} onClick={() => setMode("lite")}>Lite</button>
      <button type="button" className="net__item" aria-pressed={mode === "pro"} onClick={() => setMode("pro")}>Pro</button>
    </div>
  );
}
