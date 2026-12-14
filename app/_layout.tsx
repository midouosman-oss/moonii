import React, { useEffect } from "react";
import { BASE_THEME, GLASS_NAV, PHASE_THEME } from "@/lib/phaseTheme";
import { ActivityIndicator, View } from "react-native";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import * as Font from "expo-font";
import { useFonts } from "expo-font";
// ─── Fonts are bundled from the project (assets/fonts), NOT from
// node_modules. Expo exports package fonts (incl. @expo-google-fonts and
// @expo/vector-icons) to dist/assets/node_modules/<package>/…, and Cloudflare
// Pages does not serve paths under node_modules — it answers the SPA fallback
// (index.html, HTTP 200) instead of the font file. Font.loadAsync then gets
// HTML instead of a font, so Feather icons rendered as empty ☐ boxes and
// Playfair Display, Tenor Sans and DM Sans fell back to system fonts on the live site. Loading the
// same files from assets/fonts puts them under /assets/assets/fonts/…, which
// production serves correctly. Family names stay identical, so no other file
// changes. "feather" (lowercase) is the family @expo/vector-icons registers,
// so loading it here also means every Feather icon is ready on first paint.
const BUNDLED_FONTS = {
  PlayfairDisplay: require("../assets/fonts/PlayfairDisplay.ttf"),
  TenorSans: require("../assets/fonts/TenorSans-Regular.ttf"),
  CormorantGaramond_300Light_Italic: require("../assets/fonts/CormorantGaramond_300Light_Italic.ttf"),
  DMSans_400Regular: require("../assets/fonts/DMSans_400Regular.ttf"),
  DMSans_500Medium: require("../assets/fonts/DMSans_500Medium.ttf"),
  DMSans_700Bold: require("../assets/fonts/DMSans_700Bold.ttf"),
  feather: require("../assets/fonts/Feather.ttf"),
};
// Non-Latin script fonts (Arabic/Hindi/Bengali/Thai), bundled the same way.
// They are NOT in the blocking useFonts set above: that would make every
// user download ~1.3 MB before first paint. Instead AppTabs loads only the
// current language's pair, non-blocking, and the font stacks in lib/fonts.ts
// pick them up as soon as they arrive (system font until then — no tofu).
const SCRIPT_FONTS: Record<string, number> = {
  NotoNaskhArabic_400Regular: require("../assets/fonts/NotoNaskhArabic_400Regular.ttf"),
  NotoNaskhArabic_700Bold: require("../assets/fonts/NotoNaskhArabic_700Bold.ttf"),
  NotoSansDevanagari_400Regular: require("../assets/fonts/NotoSansDevanagari_400Regular.ttf"),
  NotoSansDevanagari_700Bold: require("../assets/fonts/NotoSansDevanagari_700Bold.ttf"),
  NotoSansBengali_400Regular: require("../assets/fonts/NotoSansBengali_400Regular.ttf"),
  NotoSansBengali_700Bold: require("../assets/fonts/NotoSansBengali_700Bold.ttf"),
  NotoSansThai_400Regular: require("../assets/fonts/NotoSansThai_400Regular.ttf"),
  NotoSansThai_700Bold: require("../assets/fonts/NotoSansThai_700Bold.ttf"),
};
import { CycleProvider, useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import { FONT_MEDIUM, SCRIPT_FONT_FAMILIES } from "@/lib/fonts";
import { useIsDesktop, DESKTOP_MAX_WIDTH } from "@/lib/layout";

function AppTabs() {
  const { settings, hasOnboarded, currentPhase } = useCycle();
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();

  // Load the current language's script fonts (ar/hi/bn/th) in the
  // background; other languages need none. Re-runs when the user switches
  // language in Profile or the Home locale picker.
  useEffect(() => {
    const families = SCRIPT_FONT_FAMILIES[settings.language] ?? [];
    const toLoad: Record<string, number> = {};
    for (const family of families) {
      if (!Font.isLoaded(family)) toLoad[family] = SCRIPT_FONTS[family];
    }
    if (Object.keys(toLoad).length) {
      Font.loadAsync(toLoad).catch(() => {
        // Non-fatal: text stays in the system script font.
      });
    }
  }, [settings.language]);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: "below-icon",
        tabBarActiveTintColor: PHASE_THEME[currentPhase].accent,
        tabBarInactiveTintColor: PHASE_THEME[currentPhase].muted,
        tabBarStyle: {
          display: hasOnboarded ? "flex" : "none",
          height: 66 + insets.bottom,
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 8),
          ...GLASS_NAV,
          backgroundColor: "rgba(255,255,255,0.9)",
          borderTopColor: "rgba(255,255,255,0.95)",
          borderTopWidth: 1,
          elevation: 12,
          // Desktop: keep the tab bar aligned with the centred content
          // column instead of stretching the five tabs across the window.
          ...(isDesktop
            ? { width: "100%", maxWidth: DESKTOP_MAX_WIDTH, alignSelf: "center" as const }
            : null),
        },
        tabBarLabelStyle: {
          fontFamily: FONT_MEDIUM,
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
      <Tabs.Screen name="article" options={{ href: null }} />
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
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: BASE_THEME.bg }}>
        <ActivityIndicator color={BASE_THEME.accent} size="large" />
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
