import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { color, GUTTER } from "@/theme";

const SKY_HEIGHT = 760;

function Sky() {
  const { width } = useWindowDimensions();
  return (
    <Svg width={width} height={SKY_HEIGHT} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="cream" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffdf9c" />
          <Stop offset="0.316" stopColor="#ffeccb" />
          <Stop offset="0.684" stopColor="#fff8ec" />
          <Stop offset="1" stopColor={color.page} />
        </LinearGradient>
        <RadialGradient id="peach" gradientUnits="userSpaceOnUse" cx={width * 0.88} cy={0} rx={width * 0.7} ry={420}>
          <Stop offset="0" stopColor="#ffa8bc" stopOpacity={0.5} />
          <Stop offset="0.7" stopColor="#ffa8bc" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={SKY_HEIGHT} fill="url(#cream)" />
      <Rect width={width} height={SKY_HEIGHT} fill="url(#peach)" />
    </Svg>
  );
}

type ScreenProps = { children: ReactNode; bottomSpace: number; refreshing?: boolean; onRefresh?: () => void };

export function Screen({ children, bottomSpace, refreshing = false, onRefresh }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <Sky />
      <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === "android"} style={styles.fill}>
        <ScrollView
          contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: GUTTER, paddingBottom: bottomSpace + 24 }}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.ink} colors={[color.ink]} progressViewOffset={insets.top} />}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.page },
  fill: { flex: 1 }
});
