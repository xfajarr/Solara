import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/Icon";
import { Txt } from "@/components/Txt";
import { color, radius } from "@/theme";

const RISE_MS = 300;
const TALL_SHARE = 0.84;

type SheetProps = { title: string; tall?: boolean; locked?: boolean; onClose: () => void; children: ReactNode };

export function Sheet({ title, tall = false, locked = false, onClose, children }: SheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: RISE_MS, easing: Easing.bezier(0.22, 0.8, 0.2, 1), useNativeDriver: true }).start();
  }, [rise]);

  const leave = () => {
    if (!locked) onClose();
  };
  const most = height * TALL_SHARE;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={leave}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: rise }]}>
        <Pressable style={styles.fill} accessibilityRole="button" accessibilityLabel="Close" onPress={leave} />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={styles.dock} pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal
          style={[styles.panel, tall && { height: most }, { maxHeight: most, paddingBottom: Math.max(12, insets.bottom), transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [most, 0] }) }] }]}
        >
          <View style={styles.head}>
            <Txt size={24} weight="medium" track={-0.04} accessibilityRole="header">{title}</Txt>
            {!locked && (
              <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={4} onPress={onClose} style={styles.close}>
                <Icon name="close" size={18} />
              </Pressable>
            )}
          </View>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrim: { backgroundColor: color.scrim },
  dock: { flex: 1, justifyContent: "flex-end" },
  panel: { flexShrink: 1, gap: 10, paddingTop: 16, paddingHorizontal: 12, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: color.surface },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40, paddingHorizontal: 8 },
  close: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radius.full, backgroundColor: color.tint }
});
