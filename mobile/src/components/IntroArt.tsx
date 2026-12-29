import { Image } from "expo-image";

const ART = {
  treasury: require("../../assets/intro/treasury.webp"),
  bars: require("../../assets/intro/bars.webp"),
  bond: require("../../assets/intro/bond.webp"),
  bubble: require("../../assets/intro/bubble.webp"),
  check: require("../../assets/intro/check.webp"),
  sprout: require("../../assets/intro/sprout.webp"),
  spark: require("../../assets/intro/spark.webp"),
  gold: require("../../assets/intro/gold.webp"),
  usdy: require("../../assets/intro/usdy.webp"),
  usdc: require("../../assets/intro/usdc.webp"),
  cetes: require("../../assets/intro/cetes.webp")
};

export type IntroArtName = keyof typeof ART;

export function IntroArt({ name, size }: { name: IntroArtName; size: number }) {
  return <Image source={ART[name]} style={{ width: size, height: size }} contentFit="contain" accessible={false} />;
}
