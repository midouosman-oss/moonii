import React, { useEffect, useState, useRef } from "react";
import { BASE_THEME } from "@/lib/phaseTheme";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import Onboarding from "@/components/Onboarding";
import AuthLanding from "@/components/AuthLanding";
import { useCycle } from "@/context/CycleContext";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { translate, LANGUAGES } from "@/lib/i18n";
import { FONT_HEADING } from "@/lib/fonts";

export default function OnboardingScreen() {
  const params = useLocalSearchParams<{ restore?: string; lang?:string; mode?:string }>();
  const restore = params.restore === "1";
  const { completeOnboarding, settings, updateSettings, currentUserId, ready, hasOnboarded } = useCycle();
  const requestedLanguage=typeof params.lang==="string"&&LANGUAGES.some(l=>l.code===params.lang)?params.lang:undefined;
  const [languageOverride,setLanguageOverride]=useState<string|undefined>(requestedLanguage);
  const language=languageOverride??settings.language;
  const t = (key: string) => translate(language, key);
  const [restoring, setRestoring] = useState(restore);
  const [completed, setCompleted] = useState(false);
  const enteredQuestionnaire=useRef(false);

  // The questionnaire is gated on a real Supabase session, never on a URL
  // parameter: a query flag is not proof of a session and must not
  // unlock this screen. When Supabase is not configured the app runs in
  // local-only mode and the questionnaire is available without an account.
  // `ready` is false while CycleProvider is still restoring the session,
  // so no decision is made on a not-yet-loaded identity.
  const authenticated = !isSupabaseConfigured || currentUserId !== null;

  useEffect(() => {
    if (!restore || !authenticated) return;
    let active = true;
    async function restoreProfile() {
      try {
        if (!isSupabaseConfigured || !supabase) throw new Error("Supabase is not configured.");
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error("No signed-in user");
        const { data, error } = await supabase
          .from("user_onboarding")
          .select("responses")
          .eq("user_id", auth.user.id)
          .maybeSingle();
        if (error) throw error;
        const responses = (data?.responses ?? {}) as Record<string, any>;
        const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
        if (saved.lastPeriodStart) {
          // Re-verify the live session right before writing: the account
          // may have changed while the remote profile was loading. Never
          // restore one account's profile into another account's state.
          const { data: current } = await supabase.auth.getUser();
          if (!current.user || current.user.id !== auth.user.id) {
            throw new Error("Moonii: session changed while restoring account profile.");
          }
          await completeOnboarding({
            lastPeriodStart: saved.lastPeriodStart,
            region: saved.region ?? "",
            notificationsEnabled: saved.notificationsEnabled ?? responses.notificationsEnabled ?? false,
            language: saved.language ?? responses.language ?? settings.language,
            cycleLength: saved.cycleLength ?? 28,
            periodLength: saved.periodLength ?? 5,
          });
          // Re-verify again after the write: a sign-out during
          // completeOnboarding must not route a signed-out user home.
          const { data: after } = await supabase.auth.getUser();
          if (!after.user || after.user.id !== auth.user.id) {
            throw new Error("Moonii: session changed while restoring account profile.");
          }
          if (active) router.replace("/");
          return;
        }
      } catch (error) {
        console.warn("Moonii: could not restore account profile", error instanceof Error ? error.message : "");
      }
      if (active) setRestoring(false);
    }
    void restoreProfile();
    return () => { active = false; };
  }, [restore, authenticated]);

  if (!ready || (restore && restoring && authenticated)) {
    return <View style={styles.loading}><ActivityIndicator color={BASE_THEME.accent} size="large" /></View>;
  }
  if (!authenticated) return <AuthLanding initialMode={params.mode==="login"?"login":"signup"} languageOverride={language}/>;
  if (restoring) {
    return <View style={styles.loading}><ActivityIndicator color={BASE_THEME.accent} size="large" /></View>;
  }

  if(!restore && hasOnboarded && !enteredQuestionnaire.current && !completed)return <Redirect href="/"/>;
  if(!hasOnboarded)enteredQuestionnaire.current=true;

  if (completed) {
    return (
      <View style={styles.screen}>
        <View style={styles.content}>
          <Text style={styles.title}>{t("completionTitle")}</Text>
          <Text style={styles.body}>{t("completionBody")}</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.replace("/")}>
            <Text style={styles.buttonText}>{t("completionButton")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <Onboarding
      key={currentUserId ?? "local"}
      accountId={currentUserId}
      language={language}
      onLanguageChange={(language) => { setLanguageOverride(language);void updateSettings({ language }).catch(()=>{}); }}
      onComplete={async (data) => {
        // Re-verify the live session immediately before persisting: the
        // account may have changed between the questionnaire's own
        // submit and this completion step. Never save one account's
        // answers under another account.
        if (isSupabaseConfigured && supabase) {
          const { data: auth } = await supabase.auth.getUser();
          if (!auth.user || auth.user.id !== currentUserId) {
            throw new Error(t("authErrorLoad"));
          }
        }
        await completeOnboarding({
          lastPeriodStart: data.lastPeriodStart,
          region: data.region ?? "",
          notificationsEnabled: data.notificationsEnabled,
          language,
        });
        setCompleted(true);
      }}
    />
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: BASE_THEME.bg, alignItems: "center", justifyContent: "center" },
  screen: { flex: 1, backgroundColor: BASE_THEME.bg, alignItems: "center", justifyContent: "center", padding: 28 },
  content: { alignItems: "center", textAlign: "center", maxWidth: 320 },
  title: { color: BASE_THEME.dark, fontSize: 28, fontFamily: FONT_HEADING, fontWeight: "300", marginBottom: 12 },
  body: { color: BASE_THEME.muted, fontSize: 15, lineHeight: 24, marginBottom: 28 },
  button: { backgroundColor: BASE_THEME.ink, borderRadius: 30, paddingVertical: 16, paddingHorizontal: 32 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
