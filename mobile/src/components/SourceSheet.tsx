import { View } from "react-native";
import type { Source } from "~/lib/stellar/types";
import { PickRow } from "@/components/PickRow";
import { Sheet } from "@/components/Sheet";
import { SOURCE_NAMES } from "@/lib/sources";

type SourceSheetProps = { title: string; sources: Source[]; selected: Source; onPick: (id: string) => void; onClose: () => void };

export function SourceSheet({ title, sources, selected, onPick, onClose }: SourceSheetProps) {
  return (
    <Sheet title={title} onClose={onClose}>
      <View>
        {sources.map((item) => (
          <PickRow key={item.id} of={item} label={item.label} hint={SOURCE_NAMES[item.code]} selected={item.id === selected.id} onPress={() => { onPick(item.id); onClose(); }} />
        ))}
      </View>
    </Sheet>
  );
}
