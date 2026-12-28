import { useWindowDimensions } from "react-native";
import { Txt } from "@/components/Txt";
import { fluid } from "@/theme";

export function Title({ children }: { children: string }) {
  const size = fluid(useWindowDimensions().width, 0.074, 28, 40);
  return <Txt size={size} weight="medium" track={-0.05} accessibilityRole="header">{children}</Txt>;
}
