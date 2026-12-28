import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import type { Source } from "~/lib/stellar/types";
import { Coin } from "@/components/Coin";
import { WEB_ORIGIN } from "@/config";
import { color } from "@/theme";

const LOGOS: Record<string, string> = { Blend: "blend", BLNT: "blnt", "Gami Labs": "gami", XOXNO: "xoxno" };
const LOGO_SHARE = 0.46;

export function PlaceCoin({ place, source, size }: { place: string; source: Source; size: number }) {
  const logo = LOGOS[place];
  const side = size * LOGO_SHARE;
  return (
    <View>
      <Coin of={source} size={size} />
      {logo && <Image source={WEB_ORIGIN + "/assets/platforms/" + logo + ".png"} accessible={false} contentFit="cover" style={[styles.logo, { width: side, height: side }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { position: "absolute", right: -6, bottom: -6, borderRadius: 999, borderWidth: 2, borderColor: color.surface, backgroundColor: color.surface }
});
