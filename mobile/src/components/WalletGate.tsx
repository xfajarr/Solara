import type { ReactNode } from "react";
import { View } from "react-native";
import type { Account } from "~/lib/stellar/types";
import { CreateWallet } from "@/components/CreateWallet";
import { Cta } from "@/components/Cta";
import { FaucetButton } from "@/components/FaucetButton";
import { PlayWalletButton } from "@/components/PlayWalletButton";
import { Problem } from "@/components/Problem";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";

export function WalletGate({ children }: { children: (account: Account) => ReactNode }) {
  const { testnet, wallet, device } = useSession();
  const { address, account } = wallet;
  if (!address) {
    if (testnet) return <PlayWalletButton />;
    if (device.status === "error") return <Problem text="Couldn't read the wallet on this phone." onRetry={device.reload} />;
    if (device.status === "unsaved") return <Cta label="Save your key" onPress={() => device.show("backup")} />;
    if (device.status === "none") return <CreateWallet />;
  }
  if (account.data === undefined || !address) {
    return account.status === "error" ? <Problem text="Couldn't load your wallet." onRetry={account.reload} /> : <Cta busy label="Loading your wallet…" onPress={account.reload} />;
  }
  if (account.data === null) {
    if (testnet) return <FaucetButton />;
    return (
      <View style={{ gap: 10 }}>
        <Txt size={15} weight="medium">Send XLM to start. Stellar needs 1 XLM to open an account.</Txt>
        <Cta label="Receive" onPress={() => device.show("receive")} />
      </View>
    );
  }
  return children(account.data);
}
