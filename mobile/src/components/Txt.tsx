import { Text } from "react-native";
import type { TextProps } from "react-native";
import { color, font } from "@/theme";

type TxtProps = TextProps & { size?: number; weight?: keyof typeof font; tone?: string; track?: number };

const LARGEST_SCALE = 1.3;

export function Txt({ size = 16, weight = "regular", tone = color.ink, track = 0, style, ...rest }: TxtProps) {
  return <Text maxFontSizeMultiplier={LARGEST_SCALE} {...rest} style={[{ fontFamily: font[weight], fontSize: size, color: tone, letterSpacing: size * track }, style]} />;
}
