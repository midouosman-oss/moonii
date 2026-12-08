import React from "react";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, StyleSheet, View, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useCycle } from "@/context/CycleContext";
import { translate } from "@/lib/i18n";

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings } = useCycle();
  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }}>
      <BrandLockup />
      <Text style={styles.heading}>{translate(settings.language, "nav_community")}</Text>
      <View style={styles.empty}>
        <Image source={require("../assets/design-reference/community-three-women.png")} style={styles.artwork} resizeMode="contain" />
        <Feather name="users" size={34} color="#C97B96" />
        <Text style={styles.title}>{translate(settings.language, "articles_coming_soon")}</Text>
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  eyebrow: { color: "#c0a0b0", letterSpacing: 3, fontSize: 10, fontFamily: "DMSans_700Bold" },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 22 },
  empty: { backgroundColor: "#fff", borderRadius: 22, padding: 34, alignItems: "center", gap: 14, minHeight: 190, justifyContent: "center" },
  title: { color: "#8e7480", fontFamily: "DMSans_500Medium", fontSize: 15 },
  artwork: { width: 180, height: 180, marginBottom: 8 },
});
