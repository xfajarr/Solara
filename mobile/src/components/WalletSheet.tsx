import { AddUsdcSheet } from "@/components/AddUsdcSheet";
import { ReceiveAddress } from "@/components/ReceiveAddress";
import { Sheet } from "@/components/Sheet";
import { WalletHome } from "@/components/WalletHome";
import { useAddUsdc } from "@/hooks/useAddUsdc";
import type { WalletView } from "@/hooks/usePrivyWallet";
import { useSession } from "@/session";

const TITLES: Record<WalletView, string> = { home: "Your wallet", receive: "Receive" };

export function WalletSheet() {
  const { privy } = useSession();
  const { view, address } = privy;
  const adding = useAddUsdc();

  if (adding.stage) return <AddUsdcSheet adding={adding} />;
  if (!view || !address) return null;
  return (
    <Sheet title={TITLES[view]} locked={privy.busy} onClose={() => privy.show(null)}>
      {view === "home" ? <WalletHome address={address} /> : <ReceiveAddress address={address} onAddUsdc={() => adding.open("usdc")} />}
    </Sheet>
  );
}
