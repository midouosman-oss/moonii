import { PHASE_THEME } from "@/lib/phaseTheme";
import React from "react";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, StyleSheet, View, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import { getTipsForPhase, type Tip } from "@/data/tipLibrary";
import { TipCard } from "@/components/TipLibrary";
import { FONT_BODY, FONT_BOLD, FONT_HEADING } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle } from "@/lib/layout";

const PHASE_COLORS: Record<Phase, string> = {
  menstrual: "#C97B96",
  follicular: "#B8CEC0",
  ovulatory: "#DFE0B0",
  luteal: "#E5C4B5",
};

/** The three pillars, exactly Movement / Mind / Nourishment. Cycle is a
 * separate destination and never replaces one of the pillars. */
const PILLARS: { name: Tip["pillar"]; key: string }[] = [
  { name: "Movement", key: "movement" },
  { name: "Mind", key: "mind" },
  { name: "Nourishment", key: "nourishment" },
];

export default function PillarsScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const { ready, hasOnboarded, settings, currentPhase } = useCycle();

  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const rtl = isRTL(settings.language);
  const phaseColor = PHASE_THEME[currentPhase].ink;
  const phaseTips = getTipsForPhase(currentPhase, settings.region);

  return (
    <ScrollView style={[styles.screen,{backgroundColor:PHASE_THEME[currentPhase].bg}]} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 20, paddingBottom: 36 }, desktopContentStyle(isDesktop)]} showsVerticalScrollIndicator={false}>
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(settings.language, "nav_pillars")}</Text>
      <Text style={[styles.subheading, rtl && styles.rtlText]}>
        {translate(settings.language, "care_heading", { phase: translate(settings.language, currentPhase) })}
      </Text>
      <Text style={[styles.intro, rtl && styles.rtlText]}>{translate(settings.language, "care_subheading")}</Text>

      {PILLARS.map(({ name, key }) => {
        const tip = phaseTips.find((item) => item.pillar === name);
        if (!tip) return null;
        return (
          <TouchableOpacity
            key={name}
            activeOpacity={0.92}
            accessibilityRole="button"
            accessibilityLabel={translate(settings.language, key)}
            onPress={() => router.push({ pathname: "/tips", params: { pillar: name } })}
            style={styles.pillarBlock}
          >
            <View style={[styles.pillarHeader, rtl && styles.rtlRow]}>
              <View style={[styles.pillarDot, { backgroundColor: phaseColor }]} />
              <Text style={[styles.pillarName, rtl && styles.rtlText]}>{translate(settings.language, key).toUpperCase()}</Text>
              <Feather name="chevron-right" size={16} color="#b09aa5" />
            </View>
            <TipCard tip={tip} language={settings.language} compact phase={currentPhase} />
          </TouchableOpacity>
        );
      })}

      <Text style={[styles.disclaimer, rtl && styles.rtlText]}>{translate(settings.language, "disclaimer")}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  rtlRow: { flexDirection: "row-reverse" },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: FONT_HEADING, marginTop: 5, marginBottom: 6 },
  subheading: { color: "#1A0E14", fontFamily: FONT_HEADING, fontSize: 20, lineHeight: 26, marginBottom: 6 },
  intro: { color: "#a8788c", fontFamily: FONT_BODY, fontSize: 12, lineHeight: 19, marginBottom: 18 },
  pillarBlock: { marginBottom: 18 },
  pillarHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8, marginLeft: 2 },
  pillarDot: { width: 8, height: 8, borderRadius: 4 },
  pillarName: { flex: 1, color: "#2E1A24", fontFamily: FONT_BOLD, fontSize: 11, letterSpacing: 2 },
  disclaimer: { fontFamily: FONT_BODY, fontSize: 10, lineHeight: 16, color: "#a8788c", marginTop: 2 },
});
