import { StyleSheet, View } from "react-native";
import { SlidingPills } from "@/components/SlidingPills";
import { color, radius, shadow } from "@/theme";

type PillSwitchProps<Id extends string> = { options: { id: Id; label: string }[]; value: Id; itemWidth: number; track?: string; onPick: (id: Id) => void };

export function PillSwitch<Id extends string>({ options, value, itemWidth, track = color.glass, onPick }: PillSwitchProps<Id>) {
  return (
    <View style={[styles.track, { backgroundColor: track }]}>
      <SlidingPills
        role="button" pills={options} active={options.findIndex((option) => option.id === value)} onPick={(index) => onPick(options[index].id)}
        itemStyle={{ width: itemWidth, minHeight: 34 }} thumbStyle={styles.thumb} activeTint={color.ink} textSize={14}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { padding: 3, borderRadius: radius.full, boxShadow: shadow.pill },
  thumb: { backgroundColor: color.surface, boxShadow: shadow.pill }
});
