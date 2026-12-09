import React from "react";
import { ActivityIndicator, View } from "react-native";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import {
  CormorantGaramond_300Light_Italic,
} from "@expo-google-fonts/cormorant-garamond";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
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
      <Tabs.Screen name="pillars" options={{ title: "Pillars", tabBarLabel: translate(settings.language, "nav_tips") }} />
      <Tabs.Screen name="community" options={{ href: null }} />
      <Tabs.Screen name="tips" options={{ href: null }} />
      <Tabs.Screen name="log" options={{ title: "Log", tabBarLabel: translate(settings.language, "nav_log") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarLabel: translate(settings.language, "nav_profile") }} />
      <Tabs.Screen name="app_backup" options={{ href: null }} />
      <Tabs.Screen name="onboarding" options={{ href: null }} />
      <Tabs.Screen name="welcome" options={{ href: null }} />
      <Tabs.Screen name="report" options={{ href: null }} />
      <Tabs.Screen name="auth-callback" options={{ href: null }} />
    </Tabs>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    CormorantGaramond_300Light_Italic,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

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
