import { BASE_THEME, PHASE_THEME } from "@/lib/phaseTheme";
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
          <View key={name} style={styles.pillarBlock}>
            <TipCard tip={tip} language={settings.language} compact phase={currentPhase} onOpen={()=>router.push({pathname:"/tips",params:{pillar:name}})}/>
          </View>
        );
      })}

      <Text style={[styles.disclaimer, rtl && styles.rtlText]}>{translate(settings.language, "disclaimer")}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  rtlRow: { flexDirection: "row-reverse" },
  heading: { color: BASE_THEME.dark, fontSize: 32, fontFamily: FONT_HEADING, fontWeight: "300", marginTop: 5, marginBottom: 6 },
  subheading: { color: BASE_THEME.dark, fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 20, lineHeight: 26, marginBottom: 6 },
  intro: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 12, lineHeight: 19, marginBottom: 18 },
  pillarBlock: { marginBottom: 18 },
  pillarHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8, marginLeft: 2 },
  pillarDot: { width: 8, height: 8, borderRadius: 4 },
  pillarName: { flex: 1, color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 11, letterSpacing: 2 },
  disclaimer: { fontFamily: FONT_BODY, fontSize: 10, lineHeight: 16, color: BASE_THEME.muted, marginTop: 2 },
});
