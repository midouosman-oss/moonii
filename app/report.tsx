import React from "react";
import { ScrollView, Text, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translate } from "@/lib/i18n";
import BrandLockup from "@/components/BrandLockup";

const PHASE_COLORS: Record<string, string> = {
  menstrual: "#C97B96",
  follicular: "#D4906A",
  ovulatory: "#72AA5A",
  luteal: "#9272C4",
};

export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings, getAllLogs } = useCycle();
  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const logs = getAllLogs();
  const entries = Object.entries(logs);
  const moodCounts: Record<string, number> = {};
  for (const [, entry] of entries) {
    for (const m of entry.moods ?? []) moodCounts[m] = (moodCounts[m] ?? 0) + 1;
  }
  const moodList = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }}>
      <BrandLockup />
      <Text style={styles.heading}>{translate(settings.language, "reports")}</Text>
      {entries.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.body}>{translate(settings.language, "log_empty")}</Text>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.sub}>{entries.length} {translate(settings.language, "report_summary", { days: entries.length, notes: entries.filter(([, e]) => e.notes).length })}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.sub}>Mood map</Text>
            {moodList.length === 0 ? (
              <Text style={styles.body}>No mood data yet.</Text>
            ) : (
              moodList.map(([mood, count]) => (
                <View key={mood} style={styles.row}>
                  <Text style={styles.body}>{mood}</Text>
                  <View style={[styles.bar, { width: Math.max(8, count * 12), backgroundColor: "#C97B96" }]} />
                  <Text style={styles.body}>{count}</Text>
                </View>
              ))
            )}
          </View>
          <View style={styles.card}>
            <Text style={styles.sub}>Phase colours</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              {Object.entries(PHASE_COLORS).map(([p, c]) => (
                <View key={p} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c }} />
              ))}
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 18 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 18, marginBottom: 12 },
  sub: { color: "#2E1A24", fontFamily: "DMSans_700Bold", fontSize: 14, marginBottom: 8 },
  body: { color: "#8e7480", fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 21 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  bar: { height: 8, borderRadius: 4 },
});