import { Redirect, router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { capitalized } from "~/lib/format";
import { Answer } from "@/components/Answer";
import { Ask } from "@/components/Ask";
import { Coin } from "@/components/Coin";
import { MarketPanel } from "@/components/MarketPanel";
import { Screen } from "@/components/Screen";
import { SmallButton } from "@/components/SmallButton";
import { Title } from "@/components/Title";
import { Txt } from "@/components/Txt";
import { assetPath } from "@/lib/paths";
import { useSession } from "@/session";
import { color, GUTTER } from "@/theme";

export default function AssetScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { mode, catalog, testnet } = useSession();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const asset = catalog.assets.find((listed) => listed.code.toLowerCase() === code.toLowerCase());
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  if (!asset && testnet) return <Redirect href={assetPath(catalog.assets[0])} />;
  return (
    <Screen bottomSpace={insets.bottom}>
      <SmallButton icon="back" label={mode === "pro" ? "Explore" : "Buy"} onPress={leave} />
      {asset ? (
        <>
          <View style={styles.head}>
            <Coin of={asset} size={64} />
            <View style={styles.names}>
              <Title>{capitalized(asset.want)}</Title>
              <Txt size={15} tone={color.muted}>{asset.name}, {asset.code}</Txt>
            </View>
          </View>
          {!testnet && <MarketPanel asset={asset} width={width - GUTTER * 2} />}
          {asset.access !== "venue" && <Ask fixed />}
          <Answer asset={asset} />
        </>
      ) : <View style={styles.head}><Title>Solara does not list that asset</Title></View>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: 18, marginBottom: 20 },
  names: { flex: 1, gap: 4 }
});
