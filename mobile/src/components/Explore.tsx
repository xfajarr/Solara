import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { marketId } from "~/lib/markets";
import type { Asset } from "~/lib/stellar/types";
import { Bone } from "@/components/Bone";
import { Chip } from "@/components/Chip";
import { MarketRow } from "@/components/MarketRow";
import { PICK_HEIGHT, PickCard, usePickWidth } from "@/components/PickCard";
import { Problem } from "@/components/Problem";
import { SearchField } from "@/components/SearchField";
import { Title } from "@/components/Title";
import { Txt } from "@/components/Txt";
import { matches } from "@/lib/search";
import { useSession } from "@/session";
import { color, GUTTER, radius, shadow } from "@/theme";

const ALL = "all";
const WAITING_ROWS = [0, 1, 2, 3, 4, 5];

export function Explore() {
  const { catalog, markets, testnet } = useSession();
  const [shelf, setShelf] = useState(ALL);
  const [query, setQuery] = useState("");
  const pickWidth = usePickWidth();

  const marketOf = (asset: Asset) => markets.data?.get(marketId(asset));
  const volumeOf = (asset: Asset) => marketOf(asset)?.volume7d ?? -1;
  const busiest = [...catalog.assets].sort((a, b) => volumeOf(b) - volumeOf(a));
  const shown = busiest.filter((asset) => (shelf === ALL || asset.shelf === shelf) && matches(asset, query));
  const waiting = !testnet && markets.status === "loading" && !markets.data;

  return (
    <>
      <Title>Explore</Title>
      {!testnet && markets.status === "error" && <View style={styles.problem}><Problem text="Couldn't load prices." onRetry={markets.reload} /></View>}
      {!testnet && (waiting || markets.data) && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.picks} snapToInterval={pickWidth + 14} decelerationRate="fast">
          {catalog.shelves.map((option) => {
            const asset = busiest.find((listed) => listed.shelf === option.id && listed.access !== "issuer");
            if (waiting) return <Bone key={option.id} style={{ width: pickWidth, height: PICK_HEIGHT, borderRadius: radius.card }} />;
            return asset && <PickCard key={option.id} asset={asset} market={marketOf(asset)} shelf={option} />;
          })}
        </ScrollView>
      )}
      <View style={styles.board}>
        <SearchField placeholder="Search bonds, gold, Nvidia" value={query} onChange={setQuery} />
        {catalog.shelves.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.kinds}>
            {[{ id: ALL, title: "All" }, ...catalog.shelves].map((option) => <Chip key={option.id} label={option.title} on={shelf === option.id} onPress={() => setShelf(option.id)} />)}
          </ScrollView>
        )}
        {waiting
          ? WAITING_ROWS.map((row) => <Bone key={row} style={styles.waitingRow} />)
          : <View>{shown.map((asset) => <MarketRow key={asset.id} asset={asset} market={marketOf(asset)} />)}</View>}
        {!waiting && shown.length === 0 && <Txt size={15} tone={color.muted} style={styles.none}>Nothing matches.</Txt>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  problem: { marginTop: 16 },
  bleed: { marginHorizontal: -GUTTER, marginBottom: -40 },
  picks: { gap: 14, paddingTop: 20, paddingBottom: 54, paddingHorizontal: GUTTER },
  board: { gap: 10, marginTop: 18, padding: 10, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  kinds: { gap: 8 },
  waitingRow: { height: 46, marginHorizontal: 6, marginVertical: 3 },
  none: { padding: 10 }
});
