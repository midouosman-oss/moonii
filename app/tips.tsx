import React from "react";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translate } from "@/lib/i18n";
import TipLibrary from "@/components/TipLibrary";

export default function TipsScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings, currentPhase } = useCycle();

  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 20, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
      <BrandLockup />
      <Text style={styles.heading}>{translate(settings.language, "nav_tips")}</Text>
      <TipLibrary phase={currentPhase} region={settings.region} language={settings.language} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  eyebrow: { color: "#c0a0b0", letterSpacing: 3, fontSize: 10, fontFamily: "DMSans_700Bold" },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 18 },
});
