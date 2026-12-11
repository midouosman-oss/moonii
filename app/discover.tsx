import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import OnboardingSite from "@/components/OnboardingSite";
import { useCycle } from "@/context/CycleContext";

// Public onboarding site (landing) for signed-out visitors.
// Safety contract — nothing existing changes:
//  • Onboarded users are redirected Home, exactly like /welcome.
//  • Signed-in users who have not onboarded keep their existing flow:
//    root sends them to /onboarding, never here (see app/index.tsx).
//  • Every CTA leads into the existing /onboarding route, which itself
//    decides between AuthLanding (signed out) and the questionnaire
//    (signed in / local-only) exactly as before. No auth bypass.
export default function DiscoverScreen() {
  const router = useRouter();
  const { ready, hasOnboarded, settings, updateSettings } = useCycle();
  // Landing-local language: updateSettings() intentionally throws for a
  // signed-out visitor when Supabase is configured (never write settings
  // without an identity), so the toggle keeps its choice in local state
  // and only persists where that is already allowed (signed-in or
  // local-only builds). The app language itself is untouched.
  const [language, setLanguage] = useState(settings.language);

  useEffect(() => {
    setLanguage(settings.language);
  }, [settings.language]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#C97B96" size="large" />
      </View>
    );
  }
  if (hasOnboarded) return <Redirect href="/" />;

  return (
    <OnboardingSite
      language={language}
      onLanguageChange={(next) => {
        setLanguage(next);
        void updateSettings({ language: next }).catch(() => {});
      }}
      onBegin={() => router.push("/onboarding")}
      onSignIn={() => router.push("/onboarding")}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: "#FDF6F4",
    alignItems: "center",
    justifyContent: "center",
  },
});
