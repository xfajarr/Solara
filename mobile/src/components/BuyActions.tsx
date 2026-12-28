import { Linking, View } from "react-native";
import { planBuy } from "~/lib/stellar/buy";
import type { Asset, SwapRoute } from "~/lib/stellar/types";
import { Cta } from "@/components/Cta";
import { FaucetButton } from "@/components/FaucetButton";
import { OrderSheet } from "@/components/OrderSheet";
import { PlayWalletButton } from "@/components/PlayWalletButton";
import { Problem } from "@/components/Problem";
import { Txt } from "@/components/Txt";
import { useOrder } from "@/hooks/useOrder";
import { useSession } from "@/session";
import { color } from "@/theme";

export function BuyActions({ asset, route, onBought }: { asset: Asset; route: SwapRoute | null; onBought: () => void }) {
  const { network, source, amount, wallet } = useSession();
  const { address, account } = wallet;
  const order = useOrder({
    network, address,
    onDone: () => {
      account.reload();
      onBought();
    }
  });

  if (asset.access === "issuer") return <Cta label="Go to the issuer" onPress={() => Linking.openURL("https://" + asset.domain)} />;
  if (!address) return <PlayWalletButton />;
  if (account.data === undefined) {
    return account.status === "error" ? <Problem text="Couldn't load your wallet." onRetry={account.reload} /> : <Cta busy label="Loading your wallet…" onPress={account.reload} />;
  }
  if (account.data === null) return <FaucetButton />;

  const plan = route && amount ? planBuy({ account: account.data, source, target: asset, amount, quotedOut: route.raw }) : null;
  const blocked = plan?.problems[0];
  return (
    <View style={{ gap: 10 }}>
      <Cta
        label={"Buy " + asset.code} disabled={!plan || Boolean(blocked)}
        onPress={() => plan && route && amount && order.open({ source, target: asset, amount, quote: route, plan })}
      />
      {blocked && <Txt size={14} tone={color.bad}>{blocked}</Txt>}
      <OrderSheet order={order} />
    </View>
  );
}
