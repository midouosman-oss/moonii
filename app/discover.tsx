import { BASE_THEME } from "@/lib/phaseTheme";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import OnboardingSite from "@/components/OnboardingSite";
import { useCycle } from "@/context/CycleContext";
import { LANGUAGES } from "@/lib/i18n";

// Public onboarding site (landing) for signed-out visitors.
// Safety contract — nothing existing changes:
//  • Onboarded users are redirected Home, exactly like /welcome.
//  • Signed-in users who have not onboarded keep their existing flow:
//    root sends them to /onboarding, never here (see app/index.tsx).
//  • Every CTA leads into the existing /onboarding route, which itself
//    decides between AuthLanding (signed out) and the questionnaire
//    (signed in / local-only) exactly as before. No auth bypass.

const SUPPORTED = new Set<string>(LANGUAGES.map((item) => item.code));

// First visit: speak the visitor's own language when Moonii supports
// it (all 17 app locales), instead of defaulting everyone to English.
function browserLanguage(): string | null {
  if (Platform.OS !== "web" || typeof navigator === "undefined") return null;
  const candidates = [
    ...(navigator.languages ?? []),
    navigator.language,
  ].filter(Boolean) as string[];
  for (const candidate of candidates) {
    const primary = candidate.toLowerCase().split("-")[0];
    if (SUPPORTED.has(primary)) return primary;
  }
  return null;
}

export default function DiscoverScreen() {
  const router = useRouter();
  const { ready, hasOnboarded, settings, updateSettings } = useCycle();
  // Landing-local language: updateSettings() intentionally throws for a
  // signed-out visitor when Supabase is configured (never write settings
  // without an identity), so the selector keeps its choice in local
  // state and only persists where that is already allowed (signed-in
  // or local-only builds).
  const [language, setLanguage] = useState(settings.language);
  const userPicked = useRef(false);
  const initialised = useRef(false);

  useEffect(() => {
    if (!ready || userPicked.current) return;
    if (!initialised.current) {
      initialised.current = true;
      // A stored non-English choice is an explicit past pick and wins;
      // otherwise follow the browser, then the app setting.
      if (settings.language && settings.language !== "en") {
        setLanguage(settings.language);
        return;
      }
      const detected = browserLanguage();
      if (detected) {
        setLanguage(detected);
        return;
      }
    }
    setLanguage(settings.language);
  }, [ready, settings.language]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={BASE_THEME.accent} size="large" />
      </View>
    );
  }
  if (hasOnboarded) return <Redirect href="/" />;

  return (
    <OnboardingSite
      language={language}
      onLanguageChange={(next) => {
        userPicked.current = true;
        setLanguage(next);
        void updateSettings({ language: next }).catch(() => {});
      }}
      onBegin={() => router.push({pathname:"/onboarding",params:{lang:language}})}
      onSignIn={() => router.push({pathname:"/onboarding",params:{lang:language,mode:"login"}})}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: BASE_THEME.bg,
    alignItems: "center",
    justifyContent: "center",
  },
});
