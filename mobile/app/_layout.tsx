import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import { Opening } from "@/components/Opening";
import { PrivyRoot } from "@/components/PrivyRoot";
import { WalletSheet } from "@/components/WalletSheet";
import { SessionProvider } from "@/session";
import { color } from "@/theme";

export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  const [loaded, failed] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold });
  if (!loaded && !failed) return null;
  return (
    <>
      <PrivyRoot>
        <SessionProvider>
          <StatusBar barStyle="dark-content" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page } }} />
          <WalletSheet />
        </SessionProvider>
      </PrivyRoot>
      <Opening />
    </>
  );
}
