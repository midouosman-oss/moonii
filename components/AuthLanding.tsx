import React, { useEffect, useState } from "react";
import { BASE_THEME } from "@/lib/phaseTheme";
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View, ScrollView } from "react-native";
import Svg, { Path } from "react-native-svg";
import { router } from "expo-router";
import BrandLockup from "@/components/BrandLockup";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import { FONT_HEADING } from "@/lib/fonts";
import { authRedirectUrl, rememberAuthLanguage, appleAuthEnabled } from "@/lib/authRedirect";
import { completionLabel } from "@/lib/mooniiCompletionLabels";
import { Feather } from "@expo/vector-icons";

export default function AuthLanding({initialMode="signup",languageOverride}: {initialMode?:"signup"|"login";languageOverride?:string}={}) {
  const { settings } = useCycle();
  const language = languageOverride ?? settings.language;
  const t = (key: string) => translate(language, key);
  const rtl = isRTL(language);
  const [mode, setMode] = useState<"signup" | "login">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  // Email awaiting confirmation: shown the resend button until confirmed.
  const [pendingEmail, setPendingEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // 60s cooldown after a successful resend so the button can't spam mail.
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  useEffect(() => {
    let active = true;
    async function continueExistingSession() {
      if (!isSupabaseConfigured || !supabase) return;
      const { data } = await supabase.auth.getSession();
      if (!active || !data.session) return;
      const sessionUserId = data.session.user.id;
      try {
        const { data: profile, error: profileError } = await supabase
          .from("user_onboarding")
          .select("responses")
          .eq("user_id", sessionUserId)
          .maybeSingle();
        if (profileError) throw profileError;
        // Re-check the session before routing: the account may have
        // changed (sign-out / sign-in) while the profile was loading.
        // Never route into one account on the strength of another's load.
        const { data: current } = await supabase.auth.getSession();
        if (!active || current.session?.user?.id !== sessionUserId) return;
        const responses = (profile?.responses ?? {}) as Record<string, any>;
        const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
        if (active) {
          router.replace(saved.lastPeriodStart ? "/" : {pathname:"/onboarding",params:{lang:language}});
        }
      } catch (caught: any) {
        if (active) setError(caught?.message || t("authErrorLoad"));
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
    if (profileError) { setError(profileError.message || t("authErrorLoad")); return; }
    // Re-verify the live session before routing: the account may have
    // changed while the profile was loading.
    const { data: current } = await supabase.auth.getUser();
    if (!current.user || current.user.id !== userId) return;
    const responses = (profile?.responses ?? {}) as Record<string, any>;
    const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
    router.replace(saved.lastPeriodStart ? "/" : {pathname:"/onboarding",params:{lang:language}});
  }

  async function handleEmailAuth() {
    if (loading) return;
    setError("");
    setInfo("");
    setPendingEmail("");
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(t("authEmailInvalid"));
      return;
    }
    if (mode === "signup" ? password.length < 8 : password.length === 0) {
      setError(t("authPasswordShort"));
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError(t("authNotConfigured"));
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        await rememberAuthLanguage(language);
        const { data, error: signUpError } = await supabase.auth.signUp({ email: trimmed, password,options:{emailRedirectTo:authRedirectUrl()} });
        if (signUpError) {
          const msg = signUpError.message.toLowerCase();
          if (msg.includes("already registered") || msg.includes("already exists")) {
            setMode("login");
            // The account exists but may still be unconfirmed — offer resend.
            setPendingEmail(trimmed);
            setError(t("authAlreadyRegistered"));
            setLoading(false);
            return;
          }
          throw signUpError;
        }
        if (!data.session) {
          setInfo(t("authConfirmEmail"));
          setPendingEmail(trimmed);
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
      const message = caught?.message || "";
      // Sign-in before confirming the email: surface the resend button
      // instead of a dead-end raw error.
      if (mode === "login" && message.toLowerCase().includes("email not confirmed")) {
        setPendingEmail(trimmed);
        setInfo(t("authConfirmEmail"));
        setError("");
      } else {
        setError(message || t("authFailed"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    if (resending || cooldown > 0 || !pendingEmail) return;
    if (!isSupabaseConfigured || !supabase) {
      setError(t("authNotConfigured"));
      return;
    }
    setResending(true);
    setError("");
    try {
      const { error: resendError } = await supabase.auth.resend({ type: "signup", email: pendingEmail,options:{emailRedirectTo:authRedirectUrl()} });
      if (resendError) throw resendError;
      setInfo(t("authResendSent"));
      setCooldown(60);
    } catch (caught: any) {
      setError(caught?.message || t("authResendFailed"));
    } finally {
      setResending(false);
    }
  }

  async function continueWithProvider(provider:"google"|"apple") {
    if (loading) return;
    if (!isSupabaseConfigured || !supabase) {
      setError(t("authTempUnavailable"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      await rememberAuthLanguage(language);
      const redirectTo = authRedirectUrl();
      const { data, error: authError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo, skipBrowserRedirect: Platform.OS !== "web" },
      });
      if (authError) throw authError;
      if (Platform.OS !== "web") {
        if (!data.url) throw new Error(t("authGoogleOpenFailed"));
        await Linking.openURL(data.url);
        // The browser now owns the flow. Reset loading so a cancelled
        // return to this screen does not leave the buttons stuck.
        setLoading(false);
      }
    } catch (caught: any) {
      setError(caught?.message || t("authGoogleFailed"));
      setLoading(false);
    }
  }

  return (
    <ScrollView style={{flex:1,backgroundColor:"#fdf0f5"}} contentContainerStyle={[styles.screen,{flexGrow:1,flex:undefined}]} keyboardShouldPersistTaps="handled">
      <View style={styles.brand}><BrandLockup large /></View>
      <View style={styles.content}>
        <Text style={[styles.title, rtl && styles.rtlDir]}>{t("authTitle")}</Text>
        <Text style={[styles.subtitle, rtl && styles.rtlDir]}>{t("authSubtitle")}</Text>

        <View style={styles.toggleRow}>
          <TouchableOpacity style={[styles.toggle, mode === "signup" && styles.toggleActive]} onPress={() => setMode("signup")}>
            <Text style={[styles.toggleText, mode === "signup" && styles.toggleTextActive, rtl && styles.rtlDir]}>{t("authCreateAccount")}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toggle, mode === "login" && styles.toggleActive]} onPress={() => setMode("login")}>
            <Text style={[styles.toggleText, mode === "login" && styles.toggleTextActive, rtl && styles.rtlDir]}>{t("authSignIn")}</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.input}
          placeholder={t("authEmailPlaceholder")}
          placeholderTextColor={BASE_THEME.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            // A different address is a different account — hide resend.
            if (pendingEmail && v.trim().toLowerCase() !== pendingEmail) setPendingEmail("");
          }}
        />
        <View style={styles.passwordRow}>
          <TextInput
            style={[styles.input, styles.passwordInput, rtl && styles.passwordInputRtl]}
            placeholder={t("authPasswordPlaceholder")}
            placeholderTextColor={BASE_THEME.muted}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity style={[styles.eye, rtl ? styles.eyeRtl : styles.eyeLtr]} onPress={() => setShowPassword((v) => !v)}>
            <Text style={styles.eyeText}>{showPassword ? t("authHidePassword") : t("authShowPassword")}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.button, loading && styles.disabled]} onPress={handleEmailAuth} disabled={loading}>
          {loading ? <ActivityIndicator color={BASE_THEME.dark} /> : null}
          <Text style={[styles.buttonText, rtl && styles.rtlDir]}>{loading ? t("authConnecting") : mode === "signup" ? t("authButtonCreate") : t("authButtonSignIn")}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.googleButton, loading && styles.disabled]} onPress={()=>continueWithProvider("google")} disabled={loading}>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45c-.28 1.48-1.12 2.73-2.38 3.57v2.97h3.86c2.26-2.09 3.56-5.16 3.56-8.73z" />
            <Path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-2.97c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.07C3.26 21.3 7.31 24 12 24z" />
            <Path fill="#FBBC05" d="M5.27 14.31c-.24-.72-.37-1.48-.37-2.31s.13-1.59.37-2.31V6.62H1.29C.47 8.24 0 10.05 0 12s.47 3.76 1.29 5.38l3.98-3.07z" />
            <Path fill="#EA4335" d="M12 4.73c1.76 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.07C6.22 6.84 8.87 4.73 12 4.73z" />
          </Svg>
          <Text style={[styles.googleButtonText, rtl && styles.rtlDir]}>{t("authButtonGoogle")}</Text>
        </TouchableOpacity>

        {appleAuthEnabled?<TouchableOpacity style={[styles.googleButton,loading&&styles.disabled]} accessibilityRole="button" onPress={()=>continueWithProvider("apple")} disabled={loading}><Feather name="smartphone" size={20} color={BASE_THEME.dark}/><Text style={[styles.googleButtonText,rtl&&styles.rtlDir]}>{completionLabel(language,"apple")}</Text></TouchableOpacity>:null}
        {error ? <Text accessibilityRole="alert" style={[styles.error, rtl && styles.rtlDir]}>{error}</Text> : null}
        {info ? <Text style={[styles.info, rtl && styles.rtlDir]}>{info}</Text> : null}
        {pendingEmail ? (
          <TouchableOpacity
            style={[styles.resendButton, (resending || cooldown > 0) && styles.disabled]}
            onPress={resendConfirmation}
            disabled={resending || cooldown > 0}
          >
            {resending ? <ActivityIndicator color={BASE_THEME.dark} /> : null}
            <Text style={[styles.resendButtonText, rtl && styles.rtlDir]}>
              {cooldown > 0 ? `${t("authResendConfirmation")} (${cooldown}s)` : t("authResendConfirmation")}
            </Text>
          </TouchableOpacity>
        ) : null}
        <Text style={[styles.footnote, rtl && styles.rtlDir]}>{t("authFootnote")}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg, justifyContent: "space-between", paddingHorizontal: 28, paddingTop: 76, paddingBottom: 48 },
  rtlDir: { writingDirection: "rtl" },
  brand: { alignItems: "center" },
  content: { width: "100%", maxWidth: 420, alignSelf: "center", marginBottom: 42 },
  title: { color: BASE_THEME.dark, fontSize: 30, lineHeight: 38, textAlign: "center", fontFamily: FONT_HEADING, fontWeight: "300", marginBottom: 12 },
  subtitle: { color: BASE_THEME.muted, fontSize: 14, lineHeight: 22, textAlign: "center", marginBottom: 28 },
  toggleRow: { flexDirection: "row", marginBottom: 16, borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: BASE_THEME.soft },
  toggle: { flex: 1, paddingVertical: 10, alignItems: "center", backgroundColor: "#FFFFFF" },
  toggleActive: { backgroundColor: BASE_THEME.soft },
  toggleText: { color: BASE_THEME.muted, fontSize: 13, fontWeight: "600" },
  toggleTextActive: { color: BASE_THEME.dark },
  input: { minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: BASE_THEME.soft, backgroundColor: "#FFFFFF", paddingHorizontal: 16, fontSize: 14, color: BASE_THEME.dark, marginBottom: 12 },
  passwordRow: { position: "relative" },
  passwordInput: { paddingRight: 70 },
  passwordInputRtl: { paddingRight: 16, paddingLeft: 70, textAlign: "right", writingDirection: "rtl" },
  eye: { position: "absolute", top: 14 },
  eyeLtr: { right: 12 },
  eyeRtl: { left: 12 },
  eyeText: { color: BASE_THEME.accent, fontSize: 12, fontWeight: "600" },
  button: { minHeight: 54, borderRadius: 30, backgroundColor: BASE_THEME.accent, alignItems: "center", justifyContent: "center", marginTop: 4, flexDirection: "row", gap: 8 },
  googleButton: { minHeight: 54, borderRadius: 30, borderWidth: 1, borderColor: BASE_THEME.soft, backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 12 },
  disabled: { opacity: 0.65 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  googleButtonText: { color: BASE_THEME.dark, fontSize: 15, fontWeight: "600" },
  error: { color: "#B42318", fontSize: 12, textAlign: "center", marginTop: 14 },
  info: { color: "#72AA5A", fontSize: 12, textAlign: "center", marginTop: 14 },
  resendButton: { minHeight: 48, borderRadius: 30, borderWidth: 1, borderColor: BASE_THEME.soft, backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 14 },
  resendButtonText: { color: BASE_THEME.dark, fontSize: 14, fontWeight: "600" },
  footnote: { color: BASE_THEME.muted, fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 22 },
});
