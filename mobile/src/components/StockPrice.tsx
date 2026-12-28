import { useWindowDimensions } from "react-native";
import { formatPrice, locale } from "~/lib/format";
import { marketId } from "~/lib/markets";
import type { Asset } from "~/lib/stellar/types";
import { Bone } from "@/components/Bone";
import { Change } from "@/components/Change";
import { Coin } from "@/components/Coin";
import { CoinCard } from "@/components/CoinCard";
import { Problem } from "@/components/Problem";
import { Txt } from "@/components/Txt";
import { useSession } from "@/session";
import { fluid } from "@/theme";

export function StockPrice({ asset }: { asset: Asset }) {
  const { markets } = useSession();
  const { width } = useWindowDimensions();
  const market = markets.data?.get(marketId(asset));
  if (!markets.data && markets.status === "error") return <Problem text="Couldn't load the price." onRetry={markets.reload} />;
  return (
    <CoinCard coin={<Coin of={asset} size={64} />} label={"Price per " + asset.code} action={<Txt weight="medium">Stocks are on the web app for now</Txt>}>
      {markets.data ? <Txt size={fluid(width, 0.08, 30, 40)} weight="medium" track={-0.05}>{formatPrice(market?.price, locale()).text}</Txt> : <Bone style={{ height: 34, maxWidth: 190 }} />}
      <Change value={market?.change7d} />
    </CoinCard>
  );
}
