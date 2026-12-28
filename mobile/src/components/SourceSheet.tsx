import { View } from "react-native";
import { PickRow } from "@/components/PickRow";
import { Sheet } from "@/components/Sheet";
import { SOURCE_NAMES } from "@/lib/sources";
import { useSession } from "@/session";

export function SourceSheet({ title, onClose }: { title: string; onClose: () => void }) {
  const { catalog, source, pickSource } = useSession();
  return (
    <Sheet title={title} onClose={onClose}>
      <View>
        {catalog.sources.map((item) => (
          <PickRow key={item.id} of={item} label={item.label} hint={SOURCE_NAMES[item.code]} selected={item.id === source.id} onPress={() => { pickSource(item.id); onClose(); }} />
        ))}
      </View>
    </Sheet>
  );
}
