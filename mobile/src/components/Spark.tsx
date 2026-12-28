import Svg, { Polygon, Polyline } from "react-native-svg";
import { color } from "@/theme";

const INSET = 3;

type SparkProps = { values: number[]; width: number; height: number; falling: boolean; filled?: boolean };

export function Spark({ values, width, height, falling, filled = false }: SparkProps) {
  if (values.length < 2 || width <= 0) return null;
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const tint = falling ? color.bad : color.good;
  const line = values
    .map((value, index) => {
      const x = INSET + (index / (values.length - 1)) * (width - INSET * 2);
      const y = height - INSET - ((value - low) / span) * (height - INSET * 2);
      return x.toFixed(1) + "," + y.toFixed(1);
    })
    .join(" ");
  return (
    <Svg width={width} height={height}>
      {filled && <Polygon points={line + " " + (width - INSET) + "," + height + " " + INSET + "," + height} fill={tint} opacity={0.14} />}
      <Polyline points={line} fill="none" stroke={tint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
