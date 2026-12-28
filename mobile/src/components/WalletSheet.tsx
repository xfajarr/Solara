import { BackupKey } from "@/components/BackupKey";
import { ReceiveAddress } from "@/components/ReceiveAddress";
import { RemoveWallet } from "@/components/RemoveWallet";
import { RestoreWallet } from "@/components/RestoreWallet";
import { Sheet } from "@/components/Sheet";
import { WalletHome } from "@/components/WalletHome";
import type { DeviceView } from "@/hooks/useDeviceWallet";
import { useSession } from "@/session";

const TITLES: Record<DeviceView, string> = { home: "Your wallet", receive: "Receive", backup: "Your secret key", restore: "I have a key", remove: "Remove wallet" };

export function WalletSheet() {
  const { device } = useSession();
  const { view, address } = device;
  if (!view) return null;
  return (
    <Sheet title={TITLES[view]} locked={device.busy} onClose={() => device.show(null)}>
      {view === "restore" && <RestoreWallet />}
      {address && view === "home" && <WalletHome address={address} />}
      {address && view === "receive" && <ReceiveAddress address={address} />}
      {address && view === "backup" && <BackupKey address={address} />}
      {address && view === "remove" && <RemoveWallet />}
    </Sheet>
  );
}
