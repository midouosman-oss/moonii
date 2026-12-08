import React, { useState } from "react";
import { ScrollView, Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translate, translateOption } from "@/lib/i18n";
import BrandLockup from "@/components/BrandLockup";

const PHASE_COLORS: Record<string, string> = {
  menstrual: "#C97B96",
  follicular: "#D4906A",
  ovulatory: "#72AA5A",
  luteal: "#9272C4",
};

function daysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function firstDayMonday(y: number, m: number) { const d = new Date(y, m, 1).getDay(); return (d + 6) % 7; }

export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings, getAllLogs } = useCycle();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const logs = getAllLogs();
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthLogs = Object.entries(logs).filter(([d]) => d.startsWith(prefix));

  const moodCounts: Record<string, number> = {};
  for (const [, entry] of monthLogs) for (const m of entry.moods ?? []) moodCounts[m] = (moodCounts[m] ?? 0) + 1;
  const moodList = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);

  const totalDays = daysInMonth(year, month);
  const offset = firstDayMonday(year, month);
  const cells: (number | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthName = translate(settings.language, `month_${month}`);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }}>
      <BrandLockup />
      <Text style={styles.heading}>{translate(settings.language, "reports")}</Text>

      <View style={styles.navRow}>
        <TouchableOpacity onPress={() => { if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1); }}>
          <Text style={styles.navBtn}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthName} {year}</Text>
        <TouchableOpacity onPress={() => { if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1); }}>
          <Text style={styles.navBtn}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.weekRow}>
          {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((w) => (
            <Text key={w} style={styles.weekDay}>{translate(settings.language, `weekday_${w}`)}</Text>
          ))}
        </View>
        <View style={styles.grid}>
          {cells.map((d, i) => {
            if (d === null) return <View key={i} style={styles.cell} />;
            const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const entry = logs[key];
            const mood = entry?.moods?.[0];
            return (
              <View key={i} style={styles.cell}>
                <Text style={styles.dayNum}>{d}</Text>
                {mood ? <View style={[styles.dot, { backgroundColor: "#C97B96" }]} /> : null}
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sub}>{monthLogs.length} {translate(settings.language, "logged_days")}</Text>
        {moodList.length === 0 ? (
          <Text style={styles.body}>{translate(settings.language, "no_mood_data")}</Text>
        ) : (
          moodList.map(([mood, count]) => (
            <View key={mood} style={styles.row}>
              <Text style={styles.body}>{translateOption(settings.language, mood)}</Text>
              <View style={[styles.bar, { width: Math.max(8, count * 12), backgroundColor: "#C97B96" }]} />
              <Text style={styles.body}>{count}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sub}>{translate(settings.language, "phase_colours")}</Text>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          {Object.entries(PHASE_COLORS).map(([p, c]) => (
            <View key={p} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c }} />
              <Text style={styles.body}>{translate(settings.language, p)}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 18 },
  navRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  navBtn: { fontSize: 24, color: "#C97B96", paddingHorizontal: 12 },
  monthLabel: { color: "#2E1A24", fontFamily: "DMSans_700Bold", fontSize: 16 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 18, marginBottom: 12 },
  weekRow: { flexDirection: "row", marginBottom: 6 },
  weekDay: { flex: 1, textAlign: "center", color: "#a8788c", fontFamily: "DMSans_500Medium", fontSize: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.28%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  dayNum: { color: "#2E1A24", fontFamily: "DMSans_400Regular", fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  sub: { color: "#2E1A24", fontFamily: "DMSans_700Bold", fontSize: 14, marginBottom: 8 },
  body: { color: "#8e7480", fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 21 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  bar: { height: 8, borderRadius: 4 },
});