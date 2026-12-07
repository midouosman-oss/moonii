import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import BrandLockup from "@/components/BrandLockup";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export default function AuthLanding() {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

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
          router.replace(saved.lastPeriodStart ? "/" : "/onboarding?authenticated=1");
        }
      } catch (caught: any) {
        if (active) setError(caught?.message || "Could not load your account. Please try again.");
      }
    }
    void continueExistingSession();
    return () => { active = false; };
  }, []);

  async function routeAfterAuth() {
    if (!supabase) return;
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) { setError(authError.message); return; }
    const userId = authData.user?.id;
    if (!userId) return;
    const { data: profile, error: profileError } = await supabase
      .from("user_onboarding")
      .select("responses")
      .eq("user_id", userId)
      .maybeSingle();
    if (profileError) { setError(profileError.message || "Could not load your profile. Please try again."); return; }
    const responses = (profile?.responses ?? {}) as Record<string, any>;
    const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
    router.replace(saved.lastPeriodStart ? "/" : "/onboarding?authenticated=1");
  }

  async function handleEmailAuth() {
    if (loading) return;
    setError("");
    setInfo("");
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError("Account service is not configured. Please set Supabase environment variables.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({ email: trimmed, password });
        if (signUpError) {
          const msg = signUpError.message.toLowerCase();
          if (msg.includes("already registered") || msg.includes("already exists")) {
            setMode("login");
            setError("This email is already registered. Please sign in.");
            setLoading(false);
            return;
          }
          throw signUpError;
        }
        if (!data.session) {
          setInfo("Please check your email to confirm your account, then sign in.");
          setLoading(false);
          return;
        }
        await routeAfterAuth();
      } else {
        const { error: loginError } = await supabase.auth.signInWithPassword({ email: trimmed, password });
        if (loginError) throw loginError;
        await routeAfterAuth();
      }
    } catch (caught: any) {
      setError(caught?.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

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

        <View style={styles.toggleRow}>
          <TouchableOpacity style={[styles.toggle, mode === "signup" && styles.toggleActive]} onPress={() => setMode("signup")}>
            <Text style={[styles.toggleText, mode === "signup" && styles.toggleTextActive]}>Create account</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toggle, mode === "login" && styles.toggleActive]} onPress={() => setMode("login")}>
            <Text style={[styles.toggleText, mode === "login" && styles.toggleTextActive]}>Sign in</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#A78C99"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <View style={styles.passwordRow}>
          <TextInput
            style={[styles.input, styles.passwordInput]}
            placeholder="Password (min 8 characters)"
            placeholderTextColor="#A78C99"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity style={styles.eye} onPress={() => setShowPassword((v) => !v)}>
            <Text style={styles.eyeText}>{showPassword ? "Hide" : "Show"}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.button, loading && styles.disabled]} onPress={handleEmailAuth} disabled={loading}>
          {loading ? <ActivityIndicator color="#2E1A24" /> : null}
          <Text style={styles.buttonText}>{loading ? "Connecting…" : mode === "signup" ? "Create account" : "Sign in"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.googleButton, loading && styles.disabled]} onPress={continueWithGoogle} disabled={loading}>
          <Text style={styles.google}>G</Text>
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </TouchableOpacity>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {info ? <Text style={styles.info}>{info}</Text> : null}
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
  toggleRow: { flexDirection: "row", marginBottom: 16, borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: "#EADBE2" },
  toggle: { flex: 1, paddingVertical: 10, alignItems: "center", backgroundColor: "#FFFFFF" },
  toggleActive: { backgroundColor: "#F5E8EE" },
  toggleText: { color: "#8F7180", fontSize: 13, fontWeight: "600" },
  toggleTextActive: { color: "#2E1A24" },
  input: { minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: "#EADBE2", backgroundColor: "#FFFFFF", paddingHorizontal: 16, fontSize: 14, color: "#2E1A24", marginBottom: 12 },
  passwordRow: { position: "relative" },
  passwordInput: { paddingRight: 70 },
  eye: { position: "absolute", right: 12, top: 14 },
  eyeText: { color: "#C97B96", fontSize: 12, fontWeight: "600" },
  button: { minHeight: 54, borderRadius: 30, backgroundColor: "#C97B96", alignItems: "center", justifyContent: "center", marginTop: 4, flexDirection: "row", gap: 8 },
  googleButton: { minHeight: 54, borderRadius: 30, borderWidth: 1, borderColor: "#EADBE2", backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 12 },
  disabled: { opacity: 0.65 },
  google: { fontSize: 19, fontWeight: "700", color: "#4285F4" },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  googleButtonText: { color: "#2E1A24", fontSize: 15, fontWeight: "600" },
  error: { color: "#B42318", fontSize: 12, textAlign: "center", marginTop: 14 },
  info: { color: "#72AA5A", fontSize: 12, textAlign: "center", marginTop: 14 },
  footnote: { color: "#A78C99", fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 22 },
});
