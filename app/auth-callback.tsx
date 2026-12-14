import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import {readAuthLanguage,authRedirectUrl} from "@/lib/authRedirect";

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{
    code?: string | string[];
    error?: string | string[];
    error_description?: string | string[];
  }>();
  const { settings } = useCycle();
  const language = settings.language;
  const t = (key: string) => translate(language, key);
  const rtl = isRTL(language);
  const [message, setMessage] = useState(t("callbackLoading"));
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  const code = Array.isArray(params.code) ? params.code[0] : params.code;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const errorDescription = Array.isArray(params.error_description)
    ? params.error_description[0]
    : params.error_description;

  useEffect(() => {
    let active = true;

    async function completeSignIn() {
      try {
        if (!isSupabaseConfigured || !supabase) {
          throw new Error(t("authNotConfigured"));
        }
        if (error) {
          throw new Error(errorDescription || error);
        }
        if (!code) {
          throw new Error(t("callbackErrorNoCode"));
        }

        const { data, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) throw exchangeError;
        if (!data.session) throw new Error(t("callbackErrorFailed"));

        if (active) {
          setMessage(t("callbackChecking"));
          const { data: profile, error: profileError } = await supabase
            .from("user_onboarding")
            .select("responses")
            .eq("user_id", data.session.user.id)
            .maybeSingle();
          if (profileError) throw profileError;
          // Re-verify the session before routing: route only the account
          // this code exchange actually signed in.
          const { data: current } = await supabase.auth.getUser();
          if (!current.user || current.user.id !== data.session.user.id) {
            throw new Error(t("callbackErrorFailed"));
          }
          const responses = (profile?.responses ?? {}) as Record<string, any>;
          const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
          const lang=await readAuthLanguage();
          if(active)router.replace(saved.lastPeriodStart ? "/" : {pathname:"/onboarding",params:{lang:lang??language}});
        }
      } catch (caught: any) {
        if (active) {
          // "invalid flow state" means the PKCE code verifier stored when
          // Google sign-in started did not survive the round-trip (the
          // browser was switched, storage was blocked, or the page was
          // refreshed). Say so in plain language instead of showing the
          // raw Supabase error, and offer a direct retry.
          const raw = String(caught?.message || "");
          const isFlowState = /invalid flow state|no valid flow state/i.test(raw);
          setFailed(true);
          setLoading(false);
          setMessage(isFlowState ? t("callbackErrorFlowState") : raw || t("callbackErrorFailed"));
        }
      }
    }

    void completeSignIn();
    return () => {
      active = false;
    };
  }, [code, error, errorDescription]);

  // Restart Google sign-in from here, in the same browser tab, so the
  // PKCE verifier is stored and read back by the same storage.
  async function retryWithGoogle() {
    if (retrying) return;
    if (!isSupabaseConfigured || !supabase) {
      setMessage(t("authNotConfigured"));
      return;
    }
    setRetrying(true);
    try {
      const redirectTo = authRedirectUrl();
      const { data, error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: Platform.OS !== "web" },
      });
      if (authError) throw authError;
      if (Platform.OS !== "web") {
        if (!data.url) throw new Error(t("authGoogleOpenFailed"));
        await Linking.openURL(data.url);
      }
    } catch (caught: any) {
      setMessage(caught?.message || t("authGoogleFailed"));
      setRetrying(false);
    }
  }

  return (
    <View style={[styles.container, null]}>
      {loading && !failed ? <ActivityIndicator color="#C97B96" size="large" /> : null}
      <Text style={[styles.message, rtl && { writingDirection: "rtl" }]}>{message}</Text>
      {failed ? (
        <>
          <TouchableOpacity
            style={[styles.button, retrying && styles.buttonDisabled]}
            onPress={retryWithGoogle}
            disabled={retrying}
          >
            {retrying ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.buttonText, rtl && { writingDirection: "rtl" }]}>{t("callbackRetryButton")}</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkButton} onPress={() => router.replace("/onboarding")}>
            <Text style={[styles.linkText, rtl && { writingDirection: "rtl" }]}>{t("callbackReturnButton")}</Text>
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FDF6F4",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 18,
  },
  message: {
    color: "#2E1A24",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    maxWidth: 320,
  },
  button: {
    marginTop: 8,
    borderRadius: 24,
    backgroundColor: "#C97B96",
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: { color: "#fff", fontWeight: "600" },
  linkButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  linkText: { color: "#C97B96", fontWeight: "600", fontSize: 14 },
});
