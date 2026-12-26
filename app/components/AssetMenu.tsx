import { Coin } from "~/components/Coin";
import type { IconName } from "~/components/Icon";
import { Menu } from "~/components/Menu";
import type { MenuItem } from "~/components/Menu";
import type { Quotes } from "~/hooks/useQuotes";
import { capitalized, formatTokens, locale } from "~/lib/format";
import { QUICK_PICKS } from "~/lib/stellar/catalog";
import type { Asset } from "~/lib/stellar/types";
import { useSession } from "~/session";

const SHELF_UI: Record<string, { icon: IconName; hint: string }> = {
  bonds: { icon: "bonds", hint: "Government debt from the US, Mexico, Brazil and more" },
  dollars: { icon: "dollars", hint: "Dollars that pay interest, like USDY" },
  stocks: { icon: "stocks", hint: "Nvidia, Apple, Tesla and more" },
  metals: { icon: "metals", hint: "Gold by the gram or the ounce, plus silver and platinum" },
  currencies: { icon: "currencies", hint: "Euros, pounds, rand, pesos and more" }
};

const item = (asset: Asset, search: string, value?: string): MenuItem => ({ id: asset.id, label: capitalized(asset.want), hint: asset.code, search, coin: <Coin asset={asset} />, value });

export function AssetMenu({ quotes, onClose }: { quotes: Quotes; onClose: () => void }) {
  const { catalog, selected, source, amount, select } = useSession();

  const picks = QUICK_PICKS
    .map((code) => catalog.assets.find((asset) => asset.code === code))
    .filter((asset): asset is Asset => Boolean(asset && asset.id !== source.id))
    .map((asset) => {
      const quoted = quotes.routes.get(asset.id);
      return item(asset, "", quoted ? formatTokens(quoted.out, null, locale()).text + " " + (asset.unit ? asset.unit.name + "s" : asset.code) : undefined);
    });

  const groups = catalog.shelves.map((shelf) => ({
    id: shelf.id,
    label: shelf.title,
    icon: SHELF_UI[shelf.id]?.icon,
    hint: SHELF_UI[shelf.id]?.hint,
    items: catalog.assets
      .filter((asset) => asset.shelf === shelf.id)
      .map((asset) => item(asset, (asset.want + " " + asset.code + " " + asset.name + " " + shelf.title).toLowerCase()))
  }));

  return (
    <Menu
      title="I want…"
      searchable
      selectedId={selected ? selected.id : ""}
      groups={groups}
      picks={{ label: amount && quotes.status === "ready" ? "What " + amount + " " + source.code + " buys right now" : "Popular", items: picks }}
      onPick={(id) => { select(id); onClose(); }}
      onClose={onClose}
    />
  );
}
