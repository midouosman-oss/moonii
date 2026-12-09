import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";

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
        if (!data.session) throw new Error("Google sign-in did not create a session.");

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
            throw new Error("Google sign-in did not create a session.");
          }
          const responses = (profile?.responses ?? {}) as Record<string, any>;
          const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
          router.replace(saved.lastPeriodStart ? "/" : "/welcome");
        }
      } catch (caught: any) {
        if (active) {
          setFailed(true);
          setMessage(caught?.message || t("callbackErrorFailed"));
        }
      }
    }

    void completeSignIn();
    return () => {
      active = false;
    };
  }, [code, error, errorDescription]);

  return (
    <View style={[styles.container, rtl && { direction: "rtl" }]}>
      <ActivityIndicator color="#C97B96" size="large" />
      <Text style={[styles.message, rtl && { writingDirection: "rtl" }]}>{message}</Text>
      {failed ? (
        <TouchableOpacity style={styles.button} onPress={() => router.replace("/onboarding")}>
          <Text style={[styles.buttonText, rtl && { writingDirection: "rtl" }]}>{t("callbackReturnButton")}</Text>
        </TouchableOpacity>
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
  buttonText: { color: "#fff", fontWeight: "600" },
});
