import { Linking, View } from "react-native";
import { planBuy } from "~/lib/stellar/buy";
import type { Asset } from "~/lib/stellar/types";
import { Cta } from "@/components/Cta";
import { OrderSheet } from "@/components/OrderSheet";
import { Txt } from "@/components/Txt";
import { WalletGate } from "@/components/WalletGate";
import { useOrder } from "@/hooks/useOrder";
import type { Quote } from "@/hooks/useQuote";
import { useSession } from "@/session";
import { color } from "@/theme";

export function BuyActions({ asset, quote }: { asset: Asset; quote: Quote }) {
  const { network, source, amount, wallet } = useSession();
  const { route, impact } = quote;
  const order = useOrder({
    network,
    wallet,
    onDone: () => {
      wallet.account.reload();
      quote.reload();
    }
  });

  if (asset.access === "issuer") return <Cta label="Go to the issuer" onPress={() => Linking.openURL("https://" + asset.domain)} />;
  return (
    <>
      <WalletGate>
        {(account) => {
          const plan = route && amount ? planBuy({ account, source, target: asset, amount, quotedOut: route.raw }) : null;
          const blocked = plan?.problems[0];
          return (
            <View style={{ gap: 10 }}>
              <Cta
                label={"Buy " + asset.code} disabled={!plan || Boolean(blocked)}
                onPress={() => plan && route && amount && order.open({ source, target: asset, amount, quote: route, impact, plan })}
              />
              {blocked && <Txt size={14} tone={color.bad}>{blocked}</Txt>}
            </View>
          );
        }}
      </WalletGate>
      <OrderSheet order={order} />
    </>
  );
}
