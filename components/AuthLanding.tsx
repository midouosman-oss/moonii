import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import BrandLockup from "@/components/BrandLockup";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export default function AuthLanding() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function continueExistingSession() {
      if (!isSupabaseConfigured || !supabase) return;
      const { data } = await supabase.auth.getSession();
      if (!active || !data.session) return;
      try {
        const { data: profile, error: profileError } = await supabase
          .from("user_onboarding")
          .select("responses")
          .eq("user_id", data.session.user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        const responses = (profile?.responses ?? {}) as Record<string, any>;
        const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
        if (active) {
          router.replace(saved.lastPeriodStart ? "/onboarding?restore=1" : "/onboarding?authenticated=1");
        }
      } catch (caught: any) {
        if (active) setError(caught?.message || "Could not load your account. Please try again.");
      }
    }
    void continueExistingSession();
    return () => { active = false; };
  }, []);

  async function continueWithGoogle() {
    if (loading) return;
    if (!isSupabaseConfigured || !supabase) {
      setError("Sign-in is temporarily unavailable. Please try again later.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const redirectTo = Platform.OS === "web"
        ? `${window.location.origin}/auth-callback`
        : "moonii://auth-callback";
      const { data, error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: Platform.OS !== "web" },
      });
      if (authError) throw authError;
      if (Platform.OS !== "web") {
        if (!data.url) throw new Error("Could not open Google sign-in.");
        await Linking.openURL(data.url);
      }
    } catch (caught: any) {
      setError(caught?.message || "Google sign-in failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.brand}><BrandLockup large /></View>
      <View style={styles.content}>
        <Text style={styles.title}>Understand your cycle. Feel more like you.</Text>
        <Text style={styles.subtitle}>Your personal space for cycle insights, daily support and wellbeing.</Text>
        <TouchableOpacity style={[styles.button, loading && styles.disabled]} onPress={continueWithGoogle} disabled={loading}>
          {loading ? <ActivityIndicator color="#2E1A24" /> : <Text style={styles.google}>G</Text>}
          <Text style={styles.buttonText}>{loading ? "Connecting…" : "Continue with Google"}</Text>
        </TouchableOpacity>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Text style={styles.footnote}>Your account keeps your profile and cycle information in sync.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FDF6F4", justifyContent: "space-between", paddingHorizontal: 28, paddingTop: 76, paddingBottom: 48 },
  brand: { alignItems: "center" },
  content: { width: "100%", maxWidth: 420, alignSelf: "center", marginBottom: 42 },
  title: { color: "#2E1A24", fontSize: 30, lineHeight: 38, textAlign: "center", fontFamily: "CormorantGaramond_300Light_Italic", marginBottom: 12 },
  subtitle: { color: "#8F7180", fontSize: 14, lineHeight: 22, textAlign: "center", marginBottom: 28 },
  button: { minHeight: 54, borderRadius: 30, borderWidth: 1, borderColor: "#EADBE2", backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 20 },
  disabled: { opacity: 0.65 },
  google: { fontSize: 19, fontWeight: "700", color: "#4285F4" },
  buttonText: { color: "#2E1A24", fontSize: 15, fontWeight: "600" },
  error: { color: "#B42318", fontSize: 12, textAlign: "center", marginTop: 14 },
  footnote: { color: "#A78C99", fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 22 },
});
