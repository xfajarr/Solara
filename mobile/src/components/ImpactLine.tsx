import { formatPercent, locale } from "~/lib/format";
import { Txt } from "@/components/Txt";
import { color } from "@/theme";

const WORTH_SAYING = 0.02;

export function ImpactLine({ impact }: { impact: number | null }) {
  if (impact === null || impact < WORTH_SAYING) return null;
  return <Txt size={15} weight="medium" tone={color.bad}>This size gets a price {formatPercent(impact * 100, locale())} worse than a small order.</Txt>;
}
