import "react-native-url-polyfill/auto";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Do not crash the entire app when Preview/Development has no Supabase
// environment variables. Authentication and remote persistence are disabled
// until configuration is provided. No placeholder credentials are used.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// On web, Supabase Auth stores the PKCE code verifier through this storage
// adapter, and the /auth-callback page reads it back to exchange the
// one-time code for a session. AsyncStorage on web is only a promise
// wrapper around window.localStorage, so use localStorage directly: the
// write is synchronous, which guarantees the verifier is flushed to the
// browser before signInWithOAuth navigates away to Google, and the
// callback reads the exact same store in the same browser. This is what
// made Google sign-in fail with "invalid flow state, no valid flow state
// found" when the verifier did not survive the round-trip.
// If localStorage is unavailable (private mode, storage blocked) fall back
// to AsyncStorage so sign-in still attempts instead of crashing.
function createWebAuthStorage() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return AsyncStorage;
    const probe = "__moonii_storage_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return {
      getItem: (key: string) => Promise.resolve(window.localStorage.getItem(key)),
      setItem: (key: string, value: string) => {
        window.localStorage.setItem(key, value);
        return Promise.resolve();
      },
      removeItem: (key: string) => {
        window.localStorage.removeItem(key);
        return Promise.resolve();
      },
    };
  } catch {
    return AsyncStorage;
  }
}

const authStorage = Platform.OS === "web" ? createWebAuthStorage() : AsyncStorage;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        storage: authStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    })
  : null;

export function getSupabaseConfigDiagnostics() {
  return {
    configured: isSupabaseConfigured,
    urlPresent: Boolean(supabaseUrl),
    anonKeyPresent: Boolean(supabaseAnonKey),
  };
}
