import { Tabs } from "expo-router/js-tabs";
import { TabBar } from "@/components/TabBar";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="earn" />
      <Tabs.Screen name="holdings" />
    </Tabs>
  );
}
