import type { ReactNode } from "react";
import { View } from "react-native";
import type { Account } from "~/lib/stellar/types";
import { Cta } from "@/components/Cta";
import { FaucetButton } from "@/components/FaucetButton";
import { PlayWalletButton } from "@/components/PlayWalletButton";
import { Problem } from "@/components/Problem";
import { SignIn } from "@/components/SignIn";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";

export function WalletGate({ children }: { children: (account: Account) => ReactNode }) {
  const { testnet, wallet, privy, showWallet } = useSession();
  const { address, account } = wallet;
  if (!address) {
    if (testnet) return <PlayWalletButton />;
    if (privy.notice) return <Txt size={15} weight="medium">{privy.notice}</Txt>;
    if (privy.status === "error") return <Problem text="Couldn't reach your wallet." onRetry={privy.reload} />;
    if (privy.status === "none") return <SignIn />;
  }
  if (account.data === undefined || !address) {
    return account.status === "error" ? <Problem text="Couldn't load your wallet." onRetry={account.reload} /> : <Cta busy label="Loading your wallet…" onPress={account.reload} />;
  }
  if (account.data === null) {
    if (testnet) return <FaucetButton />;
    return (
      <View style={{ gap: 10 }}>
        <Txt size={15} weight="medium">Send XLM to start. Stellar needs 1 XLM to open an account.</Txt>
        <Cta label="Receive" onPress={() => showWallet("receive")} />
      </View>
    );
  }
  return children(account.data);
}
