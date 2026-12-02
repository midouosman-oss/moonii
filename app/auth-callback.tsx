import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{
    code?: string | string[];
    error?: string | string[];
    error_description?: string | string[];
  }>();
  const [message, setMessage] = useState("Completing secure Google sign-in…");

  const code = Array.isArray(params.code) ? params.code[0] : params.code;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const errorDescription = Array.isArray(params.error_description)
    ? params.error_description[0]
    : params.error_description;

  useEffect(() => {
    let active = true;

    async function completeSignIn() {
      try {
        if (error) {
          throw new Error(errorDescription || error);
        }
        if (!code) {
          throw new Error("Google did not return an authentication code. Please try again.");
        }

        const { data, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) throw exchangeError;
        if (!data.session) throw new Error("Google sign-in did not create a session.");

        if (active) {
          setMessage("Signed in. Saving your Moonii profile…");
          router.replace("/onboarding");
        }
      } catch (caught: any) {
        if (active) {
          setMessage(caught?.message || "Google sign-in failed. Please try again.");
        }
      }
    }

    void completeSignIn();
    return () => {
      active = false;
    };
  }, [code, error, errorDescription]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color="#C97B96" size="large" />
      <Text style={styles.message}>{message}</Text>
      {message.toLowerCase().includes("failed") ||
      message.toLowerCase().includes("did not") ||
      message.toLowerCase().includes("please try") ? (
        <TouchableOpacity style={styles.button} onPress={() => router.replace("/onboarding")}>
          <Text style={styles.buttonText}>Return to Moonii</Text>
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
