import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { BASE_THEME } from "@/lib/phaseTheme";
import { FONT_BODY } from "@/lib/fonts";
import { translate } from "@/lib/i18n";

/** Shown while account data loads, instead of a blank screen (B6). */
export default function LoadingState({ language }: { language?: string }) {
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={translate(language, "loading")} testID="loading-state">
      <ActivityIndicator color={BASE_THEME.ink} />
      <Text style={styles.text}>{translate(language, "loading")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: BASE_THEME.bg },
  text: { fontFamily: FONT_BODY, fontSize: 13, color: BASE_THEME.muted },
});
