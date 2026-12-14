import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { FONT_BRAND } from "@/lib/fonts";

/** Moonii wordmark in the Tenor Sans typeface from the approved HTML reference + three interlocking circles. */
export default function BrandLockup({ large = false }: { large?: boolean }) {
  return (
    <View style={[styles.lockup, large && styles.lockupLarge]} accessibilityLabel="moonii">
      <View style={[styles.mark, large && styles.markLarge]} accessibilityElementsHidden>
        <View style={[styles.circle, styles.topCircle]} />
        <View style={[styles.circle, styles.leftCircle]} />
        <View style={[styles.circle, styles.rightCircle]} />
      </View>
      <Text style={[styles.wordmark, large && styles.wordmarkLarge]}>moonii</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 8, marginBottom: 4 },
  mark: { width: 25, height: 23, position: "relative" },
  circle: { position: "absolute", width: 14, height: 14, borderRadius: 7, borderWidth: 1.25, borderColor: "#2E1A24", backgroundColor: "transparent" },
  topCircle: { left: 5.5, top: 0 },
  leftCircle: { left: 0, top: 9 },
  rightCircle: { left: 11, top: 9 },
  lockupLarge: { gap: 10 },
  markLarge: { transform: [{ scale: 1.15 }] },
  wordmark: { color: "#1A0E14", fontFamily: FONT_BRAND, fontSize: 22, lineHeight: 25, letterSpacing: 4 },
  wordmarkLarge: { fontSize: 34, lineHeight: 38, letterSpacing: 4 },
});
