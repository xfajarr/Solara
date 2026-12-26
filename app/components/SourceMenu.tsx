import { SourceCoin } from "~/components/Coin";
import { Menu } from "~/components/Menu";
import { useSession } from "~/session";

const SOURCE_HINTS: Record<string, string> = { USDC: "Digital dollars", XLM: "Stellar lumens", EURC: "Digital euros" };

export function SourceMenu({ title, onClose }: { title: string; onClose: () => void }) {
  const { catalog, source, pickSource } = useSession();
  const items = catalog.sources.map((item) => ({ id: item.id, label: item.label, hint: SOURCE_HINTS[item.code], search: "", coin: <SourceCoin source={item} /> }));
  return (
    <Menu
      title={title}
      searchable={false}
      selectedId={source.id}
      groups={[{ label: "", items }]}
      onPick={(id) => { pickSource(id); onClose(); }}
      onClose={onClose}
    />
  );
}
