import { Image } from "expo-image";

const COINS = {
  gold: require("../../assets/intro/gold.webp"),
  usdy: require("../../assets/intro/usdy.webp"),
  usdc: require("../../assets/intro/usdc.webp"),
  cetes: require("../../assets/intro/cetes.webp")
};

export type IntroCoinName = keyof typeof COINS;

export function IntroCoin({ name, size }: { name: IntroCoinName; size: number }) {
  return <Image source={COINS[name]} style={{ width: size, height: size }} contentFit="contain" accessible={false} />;
}
