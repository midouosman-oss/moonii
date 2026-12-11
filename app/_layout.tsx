import React from "react";
import { ActivityIndicator, View } from "react-native";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
// ─── Fonts are bundled from the project (assets/fonts), NOT from
// node_modules. Expo exports package fonts (incl. @expo-google-fonts and
// @expo/vector-icons) to dist/assets/node_modules/<package>/…, and Cloudflare
// Pages does not serve paths under node_modules — it answers the SPA fallback
// (index.html, HTTP 200) instead of the font file. Font.loadAsync then gets
// HTML instead of a font, so Feather icons rendered as empty ☐ boxes and
// Cormorant/DM Sans fell back to system fonts on the live site. Loading the
// same files from assets/fonts puts them under /assets/assets/fonts/…, which
// production serves correctly. Family names stay identical, so no other file
// changes. "feather" (lowercase) is the family @expo/vector-icons registers,
// so loading it here also means every Feather icon is ready on first paint.
const BUNDLED_FONTS = {
  CormorantGaramond_300Light_Italic: require("../assets/fonts/CormorantGaramond_300Light_Italic.ttf"),
  DMSans_400Regular: require("../assets/fonts/DMSans_400Regular.ttf"),
  DMSans_500Medium: require("../assets/fonts/DMSans_500Medium.ttf"),
  DMSans_700Bold: require("../assets/fonts/DMSans_700Bold.ttf"),
  feather: require("../assets/fonts/Feather.ttf"),
};
import { CycleProvider, useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";

function AppTabs() {
  const { settings, hasOnboarded } = useCycle();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: "below-icon",
        tabBarActiveTintColor: "#C97B96",
        tabBarInactiveTintColor: "#b09aa5",
        tabBarStyle: {
          display: hasOnboarded ? "flex" : "none",
          height: 58 + insets.bottom,
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: "#FDF6F4",
          borderTopColor: "#f0e2e8",
          borderTopWidth: 1,
          elevation: 12,
          ...(isRTL(settings.language) ? { direction: "rtl" } : null),
        },
        tabBarLabelStyle: {
          fontFamily: "DMSans_500Medium",
          fontSize: 10,
          marginTop: 1,
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Feather.glyphMap> = {
            index: "home",
            cycle: "calendar",
            pillars: "layers",
            community: "users",
            log: "edit-3",
            profile: "user",
          };
          return <Feather name={icons[route.name] ?? "circle"} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarLabel: translate(settings.language, "nav_home") }} />
      <Tabs.Screen name="cycle" options={{ title: "Cycle", tabBarLabel: translate(settings.language, "nav_cycle") }} />
      <Tabs.Screen name="pillars" options={{ title: "Pillars", tabBarLabel: translate(settings.language, "nav_pillars") }} />
      <Tabs.Screen name="community" options={{ href: null }} />
      <Tabs.Screen name="tips" options={{ href: null }} />
      <Tabs.Screen name="log" options={{ title: "Log", tabBarLabel: translate(settings.language, "nav_log") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarLabel: translate(settings.language, "nav_profile") }} />
      <Tabs.Screen name="app_backup" options={{ href: null }} />
      <Tabs.Screen name="onboarding" options={{ href: null }} />
      <Tabs.Screen name="discover" options={{ href: null }} />
      <Tabs.Screen name="welcome" options={{ href: null }} />
      <Tabs.Screen name="report" options={{ href: null }} />
      <Tabs.Screen name="auth-callback" options={{ href: null }} />
    </Tabs>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(BUNDLED_FONTS);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#FDF6F4" }}>
        <ActivityIndicator color="#C97B96" size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <CycleProvider>
        <AppTabs />
      </CycleProvider>
    </SafeAreaProvider>
  );
}
