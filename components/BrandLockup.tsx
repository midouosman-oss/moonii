import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { FONT_BRAND } from "@/lib/fonts";
import { useCycle } from "@/context/CycleContext";
import { PHASE_THEME } from "@/lib/phaseTheme";

/** Original Moonii signature: lowercase Tenor Sans wordmark + three interlocking circles. */
export default function BrandLockup({ large = false }: { large?: boolean }) {\n  const { currentPhase } = useCycle();\n  const brandColor = PHASE_THEME[currentPhase].dark;
  return (
    <View style={[styles.lockup, large && styles.lockupLarge]} accessibilityLabel="moonii">
      <View style={[styles.mark, large && styles.markLarge]} accessibilityElementsHidden>
        <View style={[styles.circle, styles.topCircle, { borderColor: brandColor }]} />
        <View style={[styles.circle, styles.leftCircle, { borderColor: brandColor }]} />
        <View style={[styles.circle, styles.rightCircle, { borderColor: brandColor }]} />
      </View>
      <Text style={[styles.wordmark, large && styles.wordmarkLarge, { color: brandColor }]}>moonii</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 8, marginBottom: 4 },
  mark: { width: 25, height: 23, position: "relative" },
  circle: { position: "absolute", width: 14, height: 14, borderRadius: 7, borderWidth: 1.25, borderColor: "#2a1818", backgroundColor: "transparent" },
  topCircle: { left: 5.5, top: 0 },
  leftCircle: { left: 0, top: 9 },
  rightCircle: { left: 11, top: 9 },
  lockupLarge: { gap: 10 },
  markLarge: { transform: [{ scale: 1.15 }] },
  wordmark: { color: "#2a1818", fontFamily: FONT_BRAND, fontSize: 22, lineHeight: 25, letterSpacing: 4 },
  wordmarkLarge: { fontSize: 34, lineHeight: 38, letterSpacing: 4 },
});
