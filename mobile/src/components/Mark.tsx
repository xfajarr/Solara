import Svg, { Circle, Path } from "react-native-svg";
import { color } from "@/theme";

const VIEW_BOX = "0 0 96 96";

const arc = <Path fill={color.ink} d="M84.64 53.15A37 37 0 1 1 65.37 15.33L61.14 23.28A28 28 0 1 0 75.73 51.90Z" />;
const core = <Circle fill={color.ink} cx={48} cy={48} r={20} />;

type MarkProps = { size: number };

export function Mark({ size }: MarkProps) {
  return <Svg viewBox={VIEW_BOX} width={size} height={size} accessibilityRole="image" accessibilityLabel="Solara">{arc}{core}</Svg>;
}

export function MarkArc({ size }: MarkProps) {
  return <Svg viewBox={VIEW_BOX} width={size} height={size}>{arc}</Svg>;
}

export function MarkCore({ size }: MarkProps) {
  return <Svg viewBox={VIEW_BOX} width={size} height={size}>{core}</Svg>;
}
