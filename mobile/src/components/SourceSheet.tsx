import { View } from "react-native";
import { SOURCES } from "~/lib/stellar/catalog";
import { PickRow } from "@/components/PickRow";
import { Sheet } from "@/components/Sheet";
import { useSession } from "@/session";

const SOURCE_HINTS: Record<string, string> = { USDC: "Digital dollars", XLM: "Stellar lumens", EURC: "Digital euros" };

export function SourceSheet({ onClose }: { onClose: () => void }) {
  const { source, pickSource } = useSession();
  return (
    <Sheet title="Pay with" onClose={onClose}>
      <View>
        {SOURCES.map((item) => (
          <PickRow key={item.id} of={item} label={item.label} hint={SOURCE_HINTS[item.code]} selected={item.id === source.id} onPress={() => { pickSource(item.id); onClose(); }} />
        ))}
      </View>
    </Sheet>
  );
}
