import React from "react";
import { BASE_THEME } from "@/lib/phaseTheme";
import { ScrollView, Text, View, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import BrandLockup from "@/components/BrandLockup";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import { FONT_HEADING } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const { ready, hasOnboarded, settings } = useCycle();
  const language = settings.language;
  const t = (key: string) => translate(language, key);
  const rtl = isRTL(language);
  if (!ready) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={BASE_THEME.accent} size="large" />
        <Text style={[styles.body, rtl && styles.rtlDir]}>{t("loading")}</Text>
      </View>
    );
  }
  if (hasOnboarded) return <Redirect href="/" />;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[{ paddingTop: insets.top + 40, paddingHorizontal: 28, paddingBottom: 40 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH), null]}>
      <BrandLockup large />
      <Text style={[styles.title, rtl && styles.rtlDir]}>{t("welcomeTitle")}</Text>
      <Text style={[styles.body, rtl && styles.rtlDir]}>{t("welcomeBody")}</Text>
      <TouchableOpacity style={styles.cta} onPress={() => router.replace("/onboarding")}>
        <Text style={[styles.ctaText, rtl && styles.rtlDir]}>{t("welcomeBegin")}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  rtlDir: { writingDirection: "rtl" },
  title: { color: BASE_THEME.dark, fontSize: 34, fontFamily: FONT_HEADING, fontWeight: "300", marginTop: 24, marginBottom: 12, textAlign: "center" },
  body: { color: BASE_THEME.muted, fontSize: 15, lineHeight: 24, textAlign: "center", marginBottom: 40 },
  cta: { backgroundColor: BASE_THEME.accent, borderRadius: 30, paddingVertical: 16, alignItems: "center" },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});