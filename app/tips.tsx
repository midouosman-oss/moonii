import React from "react";
import LoadingState from "@/components/LoadingState";
import { BASE_THEME, PHASE_THEME } from "@/lib/phaseTheme";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import TipLibrary from "@/components/TipLibrary";
import type { Tip } from "@/data/tipLibrary";
import { FONT_HEADING } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";

const PILLAR_PARAMS: Tip["pillar"][] = ["Movement", "Mind", "Nourishment"];

/** Inner destination (not a tab). Shows the full phase-aware tip library, or
 * one pillar's tips when opened from the Pillars screen. */
export default function TipsScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, currentPhase } = useCycle();
  const params = useLocalSearchParams<{ pillar?: string }>();

  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const pillar = PILLAR_PARAMS.includes(params.pillar as Tip["pillar"])
    ? (params.pillar as Tip["pillar"])
    : undefined;
  const rtl = isRTL(settings.language);

  return (
    <ScrollView style={[styles.screen, { backgroundColor: PHASE_THEME[currentPhase].bg }]} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 20, paddingBottom: 36 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]} showsVerticalScrollIndicator={false}>
      <BrandLockup />
      {pillar ? null : (
        <Text style={[styles.heading, rtl && styles.rtlText]}>
          {translate(settings.language, "tips_title")}
        </Text>
      )}
      <TipLibrary phase={currentPhase} region={settings.region} language={settings.language} pillar={pillar} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  heading: { color: BASE_THEME.dark, fontSize: 19, lineHeight: 24, fontFamily: FONT_HEADING, fontWeight: "400", marginTop: 5, marginBottom: 14 },
});
