import { useState } from "react";
import { SectionList, StyleSheet } from "react-native";
import { capitalized } from "~/lib/format";
import { ASSETS, QUICK_PICKS, SHELVES } from "~/lib/stellar/catalog";
import type { Asset } from "~/lib/stellar/types";
import { PickRow } from "@/components/PickRow";
import { SearchField } from "@/components/SearchField";
import { Sheet } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { matches } from "@/lib/search";
import { useSession } from "@/session";
import { color } from "@/theme";

const POPULAR = QUICK_PICKS.map((code) => ASSETS.find((asset) => asset.code === code)).filter((asset): asset is Asset => asset !== undefined);

function sectionsFor(query: string) {
  const shelves = SHELVES
    .map((shelf) => ({ key: shelf.id, title: shelf.title, data: ASSETS.filter((asset) => asset.shelf === shelf.id && matches(asset, query)) }))
    .filter((section) => section.data.length > 0);
  return query.trim() ? shelves : [{ key: "popular", title: "Popular", data: POPULAR }, ...shelves];
}

export function AssetSheet({ onClose }: { onClose: () => void }) {
  const { selected, select } = useSession();
  const [query, setQuery] = useState("");
  const pick = (id: string) => {
    select(id);
    onClose();
  };

  return (
    <Sheet title="I want…" tall onClose={onClose}>
      <SearchField placeholder="Search gold, Nvidia, euros" value={query} onChange={setQuery} />
      <SectionList
        style={styles.list}
        sections={sectionsFor(query)}
        keyExtractor={(asset, index) => asset.id + index}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => <Txt size={13} weight="medium" tone={color.muted} style={styles.group}>{section.title}</Txt>}
        renderItem={({ item }) => <PickRow of={item} label={capitalized(item.want)} hint={item.code} selected={item.id === selected.id} onPress={() => pick(item.id)} />}
        ListEmptyComponent={<Txt size={15} tone={color.muted} style={styles.group}>Nothing matches.</Txt>}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  group: { marginTop: 14, marginBottom: 4, marginHorizontal: 12 }
});
