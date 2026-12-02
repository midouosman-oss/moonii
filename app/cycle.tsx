import React from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate } from "@/lib/i18n";

const COLORS: Record<Phase, string> = {
  menstrual: "#C97B96",
  follicular: "#7ab090",
  ovulatory: "#9a9a50",
  luteal: "#c4836a",
};

export default function CycleScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings, currentPhase, cycleDay, getAllLogs } = useCycle();

  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const color = COLORS[currentPhase];
  const reportLogs = getAllLogs();
  const reportDays = Object.keys(reportLogs).length;
  const reportNotes = Object.values(reportLogs).filter((entry) => !!entry.notes?.trim()).length;
  const start = settings.lastPeriodStart ? new Date(settings.lastPeriodStart + "T00:00:00") : null;
  const nextPeriod = start ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + settings.cycleLength) : null;
  const nextPeriodLabel = nextPeriod
    ? nextPeriod.toLocaleDateString(settings.language || undefined, { day: "numeric", month: "long", year: "numeric" })
    : "Add your last period date in your profile";

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: 36 }]} showsVerticalScrollIndicator={false}>
      <Text style={styles.eyebrow}>MOONII</Text>
      <Text style={styles.heading}>{translate(settings.language, "your_cycle")}</Text>
      <View style={[styles.hero, { borderTopColor: color }]}>
        <Text style={[styles.day, { color }]}>{cycleDay}</Text>
        <Text style={styles.dayLabel}>{translate(settings.language, "day_of_cycle")}</Text>
        <View style={[styles.phasePill, { backgroundColor: color + "18" }]}>
          <Text style={[styles.phase, { color }]}>{translate(settings.language, currentPhase)}</Text>
        </View>
        <Text style={styles.meta}>{settings.cycleLength}-day cycle · {settings.periodLength}-day period</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>CURRENT PHASE</Text>
        <Text style={styles.cardTitle}>{translate(settings.language, currentPhase)}</Text>
        <Text style={styles.body}>You are on day {cycleDay} of your cycle. Cycle timing can vary, so use these dates as estimates rather than predictions.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>NEXT PERIOD · ESTIMATE</Text>
        <Text style={styles.cardTitle}>{nextPeriodLabel}</Text>
        <Text style={styles.body}>Based on your last recorded period start and usual cycle length.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>REPORTS</Text>
        <Text style={styles.cardTitle}>Your cycle history</Text>
        <Text style={styles.body}>{reportDays} days logged · {reportNotes} notes saved</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  content: { paddingHorizontal: 22 },
  eyebrow: { color: "#c0a0b0", letterSpacing: 3, fontSize: 10, fontFamily: "DMSans_700Bold" },
  heading: { color: "#1a1015", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 22 },
  hero: { backgroundColor: "#fff", borderRadius: 24, borderTopWidth: 3, padding: 26, alignItems: "center", marginBottom: 16 },
  day: { fontSize: 76, lineHeight: 84, fontFamily: "CormorantGaramond_300Light_Italic" },
  dayLabel: { color: "#b09aa5", fontSize: 9, letterSpacing: 2, fontFamily: "DMSans_700Bold" },
  phasePill: { borderRadius: 30, paddingHorizontal: 15, paddingVertical: 7, marginTop: 16 },
  phase: { fontFamily: "DMSans_700Bold", fontSize: 13, textTransform: "capitalize" },
  meta: { color: "#a8788c", fontFamily: "DMSans_400Regular", fontSize: 12, marginTop: 12 },
  card: { backgroundColor: "#fff", borderRadius: 20, padding: 20, marginBottom: 14 },
  cardLabel: { color: "#c0a0b0", fontFamily: "DMSans_700Bold", fontSize: 9, letterSpacing: 2 },
  cardTitle: { color: "#3a2030", fontFamily: "DMSans_700Bold", fontSize: 18, marginTop: 9, textTransform: "capitalize" },
  body: { color: "#8e7480", fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 21, marginTop: 8 },
});
