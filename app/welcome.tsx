import React from "react";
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
        <ActivityIndicator color="#C97B96" size="large" />
        <Text style={[styles.body, rtl && styles.rtlDir]}>{t("loading")}</Text>
      </View>
    );
  }
  if (hasOnboarded) return <Redirect href="/" />;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[{ paddingTop: insets.top + 40, paddingHorizontal: 28, paddingBottom: 40 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH), rtl && { direction: "rtl" }]}>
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
  screen: { flex: 1, backgroundColor: "#FDF6F4" },
  rtlDir: { writingDirection: "rtl" },
  title: { color: "#2E1A24", fontSize: 34, fontFamily: FONT_HEADING, marginTop: 24, marginBottom: 12, textAlign: "center" },
  body: { color: "#8F7180", fontSize: 15, lineHeight: 24, textAlign: "center", marginBottom: 40 },
  cta: { backgroundColor: "#C97B96", borderRadius: 30, paddingVertical: 16, alignItems: "center" },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});