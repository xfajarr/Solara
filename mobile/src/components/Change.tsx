import { formatPercent, locale } from "~/lib/format";
import { Txt } from "@/components/Txt";
import { color } from "@/theme";

const FLAT = 0.01;

export function Change({ value, size = 13 }: { value: number | null | undefined; size?: number }) {
  if (value == null) return null;
  const percent = Math.abs(value * 100) < FLAT ? 0 : value * 100;
  return <Txt size={size} weight="medium" tone={percent < 0 ? color.bad : color.good}>{(percent > 0 ? "+" : "") + formatPercent(percent, locale())}</Txt>;
}
