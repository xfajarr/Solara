import type { BottomTabBarProps } from "expo-router/js-tabs";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName } from "@/components/Icon";
import { SlidingPills } from "@/components/SlidingPills";
import { useKeyboardOpen } from "@/hooks/useKeyboardOpen";
import { useSession } from "@/session";
import type { Mode } from "@/session";
import { color, radius, shadow } from "@/theme";

type Tab = { id: string; label: string; icon: IconName };

const EARN: Tab = { id: "earn", label: "Earn", icon: "leaf" };
const TABS: Record<Mode, Tab[]> = {
  lite: [{ id: "index", label: "Buy", icon: "bag" }, EARN, { id: "holdings", label: "Holdings", icon: "holdings" }],
  pro: [{ id: "index", label: "Explore", icon: "stocks" }, EARN, { id: "holdings", label: "Portfolio", icon: "holdings" }]
};

const EDGE = 16;
const BAR_HEIGHT = 66;

export function useTabBarSpace() {
  return Math.max(EDGE, useSafeAreaInsets().bottom) + BAR_HEIGHT + EDGE;
}

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { mode } = useSession();
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const tabs = TABS[mode];
  const current = state.routes[state.index];
  if (keyboardOpen) return null;

  const open = (index: number) => {
    const route = state.routes.find((listed) => listed.name === tabs[index].id);
    if (!route) return;
    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (route.key !== current.key && !event.defaultPrevented) navigateToTab(route.key);
  };

  return (
    <View style={[styles.bar, { bottom: Math.max(EDGE, insets.bottom) }]}>
      <SlidingPills
        role="tab" pills={tabs} active={tabs.findIndex((tab) => tab.id === current.name)} onPick={open}
        itemStyle={styles.item} thumbStyle={styles.thumb} activeTint={color.surface} textSize={15}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", left: EDGE, right: EDGE, height: BAR_HEIGHT, padding: 6, borderWidth: 1, borderColor: "rgba(23, 19, 14, 0.06)", borderRadius: radius.full, backgroundColor: "rgba(255, 255, 255, 0.96)", boxShadow: shadow.bar },
  item: { flex: 1, minHeight: 52 },
  thumb: { backgroundColor: color.ink }
});
