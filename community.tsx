import React from "react";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, StyleSheet, View, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings } = useCycle();
  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const rtl = isRTL(settings.language);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }, rtl && { direction: "rtl" }]}>
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(settings.language, "nav_community")}</Text>
      <View style={styles.empty}>
        <Image
          source={require("../assets/design-reference/community-three-women.png")}
          style={styles.artwork}
          resizeMode="contain"
          accessibilityLabel={translate(settings.language, "nav_community")}
        />
        {/* No articles are invented here. */}
        <Text style={[styles.title, rtl && styles.rtlText]}>{translate(settings.language, "articles_coming_soon")}</Text>
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 22 },
  empty: { backgroundColor: "#fff", borderRadius: 22, padding: 34, alignItems: "center", gap: 14, minHeight: 190, justifyContent: "center" },
  title: { color: "#8e7480", fontFamily: "DMSans_500Medium", fontSize: 15 },
  artwork: { width: 180, height: 180, marginBottom: 8 },
});
