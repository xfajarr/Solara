import { View } from "react-native";
import { AddUsdcSheet } from "@/components/AddUsdcSheet";
import { BackupKey } from "@/components/BackupKey";
import { Problem } from "@/components/Problem";
import { ReceiveAddress } from "@/components/ReceiveAddress";
import { RemoveWallet } from "@/components/RemoveWallet";
import { RestoreWallet } from "@/components/RestoreWallet";
import { Sheet } from "@/components/Sheet";
import { WalletHome } from "@/components/WalletHome";
import { useAddUsdc } from "@/hooks/useAddUsdc";
import type { DeviceView } from "@/hooks/useDeviceWallet";
import { useScreenGuard } from "@/hooks/useScreenGuard";
import { useSession } from "@/session";

const TITLES: Record<DeviceView, string> = { home: "Your wallet", receive: "Receive", backup: "Your secret key", restore: "I have a key", remove: "Remove wallet" };

export function WalletSheet() {
  const { device } = useSession();
  const { view, address } = device;
  const secret = view === "backup";
  const guard = useScreenGuard(secret);
  const adding = useAddUsdc();

  if (adding.stage) return <AddUsdcSheet adding={adding} />;
  if (!view || (guard.active !== secret && !guard.failed)) return null;
  return (
    <Sheet key={secret ? "secret" : "open"} title={TITLES[view]} locked={device.busy} onClose={() => device.show(null)}>
      {view === "restore" && <RestoreWallet />}
      {address && view === "home" && <WalletHome address={address} />}
      {address && view === "receive" && <ReceiveAddress address={address} onAddUsdc={() => adding.open("usdc")} />}
      {address && secret && guard.active && <BackupKey address={address} />}
      {secret && guard.failed && <View style={{ padding: 8 }}><Problem text="Couldn't block screenshots." onRetry={guard.retry} /></View>}
      {address && view === "remove" && <RemoveWallet />}
    </Sheet>
  );
}
