import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Screen } from "@/components/Screen";
import { useTabBarSpace } from "@/components/TabBar";

export function TabScreen({ children, refreshing, onRefresh }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  return (
    <Screen bottomSpace={useTabBarSpace()} refreshing={refreshing} onRefresh={onRefresh}>
      <Header />
      {children}
    </Screen>
  );
}
