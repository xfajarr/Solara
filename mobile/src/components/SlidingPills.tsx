import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/Icon";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

type Pill = { id: string; label: string; icon?: IconName };

type SlidingPillsProps = {
  role: "tab" | "button";
  pills: Pill[];
  active: number;
  onPick: (index: number) => void;
  itemStyle: StyleProp<ViewStyle>;
  thumbStyle: StyleProp<ViewStyle>;
  activeTint: string;
  textSize: number;
};

const SLIDE_MS = 340;

export function SlidingPills({ role, pills, active, onPick, itemStyle, thumbStyle, activeTint, textSize }: SlidingPillsProps) {
  const [width, setWidth] = useState(0);
  const place = useRef(new Animated.Value(active)).current;

  useEffect(() => {
    Animated.timing(place, { toValue: active, duration: SLIDE_MS, easing: Easing.bezier(0.22, 0.8, 0.2, 1), useNativeDriver: true }).start();
  }, [active, place]);

  const step = width / pills.length;
  return (
    <View style={styles.row} accessibilityRole={role === "tab" ? "tablist" : undefined} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Animated.View style={[styles.thumb, thumbStyle, { width: step, transform: [{ translateX: Animated.multiply(place, step) }] }]} />
      {pills.map((pill, index) => {
        const tint = index === active ? activeTint : color.muted;
        return (
          <Pressable key={pill.id} accessibilityRole={role} accessibilityState={{ selected: index === active }} hitSlop={{ top: 6, bottom: 6 }} onPress={() => onPick(index)} style={[styles.item, itemStyle]}>
            {pill.icon && <Icon name={pill.icon} size={22} tint={tint} />}
            <Txt size={textSize} weight={pill.icon ? "semibold" : "medium"} tone={tint} numberOfLines={1}>{pill.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  thumb: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: radius.full },
  item: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }
});
