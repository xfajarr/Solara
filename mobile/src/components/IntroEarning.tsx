import { StyleSheet, View } from "react-native";
import { IntroCoin } from "@/components/IntroCoin";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

export function IntroEarning() {
  return (
    <View style={styles.disc}>
      <IntroCoin name="usdy" size={96} />
      <View style={styles.pill}>
        <Txt size={15} weight="semibold" tone={color.surface}>Earning</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: { width: 188, height: 188, alignItems: "center", justifyContent: "center", borderRadius: radius.full, backgroundColor: color.glass },
  pill: { position: "absolute", right: -8, bottom: 26, paddingVertical: 7, paddingHorizontal: 14, borderRadius: radius.full, backgroundColor: color.good }
});
