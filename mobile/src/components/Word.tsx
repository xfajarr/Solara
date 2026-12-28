import { Txt } from "@/components/Txt";
import { color } from "@/theme";

export function Word({ size, children }: { size: number; children: string }) {
  return <Txt size={size} weight="medium" track={-0.05} tone={color.soft}>{children}</Txt>;
}
