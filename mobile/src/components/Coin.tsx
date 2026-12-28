import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { Asset, Source } from "~/lib/stellar/types";
import { Txt } from "@/components/Txt";
import { WEB_ORIGIN } from "@/config";
import { color, shelfColor } from "@/theme";

const ART_SCALE = 1.2;

const initials = (code: string) => code.replace(/^y/, "").slice(0, 2).toUpperCase();

export function Coin({ of, size }: { of: Asset | Source; size: number }) {
  const [brokenIcon, setBrokenIcon] = useState("");
  const box = { width: size, height: size };

  if (brokenIcon === of.icon) {
    const backgroundColor = "shelf" in of ? shelfColor[of.shelf].coin : color.ink;
    return (
      <View style={[box, styles.fallback, { backgroundColor }]}>
        <Txt size={size * 0.34} weight="semibold" tone={color.surface}>{initials(of.code)}</Txt>
      </View>
    );
  }
  return <Image source={WEB_ORIGIN + "/" + of.icon} style={[box, of.art ? styles.art : styles.round]} contentFit={of.art ? "contain" : "cover"} transition={150} accessible={false} onError={() => setBrokenIcon(of.icon)} />;
}

const styles = StyleSheet.create({
  art: { transform: [{ scale: ART_SCALE }] },
  round: { borderRadius: 999 },
  fallback: { borderRadius: 999, alignItems: "center", justifyContent: "center" }
});
