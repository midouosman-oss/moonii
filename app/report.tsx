import React, { useState } from "react";
import { ScrollView, Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate, translateOption, isRTL } from "@/lib/i18n";
import BrandLockup from "@/components/BrandLockup";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";
import { loggedDaysLabel } from "@/lib/plural";

const PHASE_COLORS: Record<string, string> = {
  menstrual: "#C97B96",
  follicular: "#D4906A",
  ovulatory: "#72AA5A",
  luteal: "#9272C4",
};

function daysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function firstDayMonday(y: number, m: number) { const d = new Date(y, m, 1).getDay(); return (d + 6) % 7; }

function phaseForDay(day: number, cycleLength: number, periodLength: number): Phase {
  const ovulationStart = Math.floor(cycleLength / 2);
  if (day <= periodLength) return "menstrual";
  if (day < ovulationStart) return "follicular";
  if (day < Math.min(cycleLength + 1, ovulationStart + 3)) return "ovulatory";
  return "luteal";
}

/** Phase colour for a calendar date, derived from the recorded last period
 * start. Falls back to rose when no cycle anchor is stored, so the map never
 * fabricates a phase. */
function phaseColorForDate(dateKey: string, lastPeriodStart: string | null, cycleLength: number, periodLength: number): string {
  if (!lastPeriodStart) return PHASE_COLORS.menstrual;
  const start = new Date(`${lastPeriodStart}T00:00:00`);
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(date.getTime())) return PHASE_COLORS.menstrual;
  const diffDays = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const cycleDay = ((diffDays % cycleLength) + cycleLength) % cycleLength + 1;
  return PHASE_COLORS[phaseForDay(cycleDay, cycleLength, periodLength)];
}

export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, getAllLogs } = useCycle();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const rtl = isRTL(settings.language);
  const logs = getAllLogs();
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthLogs = Object.entries(logs).filter(([d]) => d.startsWith(prefix));

  const moodCounts: Record<string, number> = {};
  for (const [, entry] of monthLogs) for (const m of entry.moods ?? []) moodCounts[m] = (moodCounts[m] ?? 0) + 1;
  const moodList = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
  const movementDays = monthLogs.filter(([, entry]) => (entry.movement ?? []).length > 0).length;
  const mindDays = monthLogs.filter(([, entry]) => (entry.moods ?? []).length > 0 || !!entry.sleep).length;
  const nourishmentDays = monthLogs.filter(([, entry]) => (entry.nourishment ?? []).length > 0).length;

  const totalDays = daysInMonth(year, month);
  const offset = firstDayMonday(year, month);
  const cells: (number | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthName = translate(settings.language, `month_${month}`);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH), rtl && { flexDirection: "row-reverse" }]}>
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(settings.language, "reports")}</Text>

      <View style={styles.navRow}>
        <TouchableOpacity onPress={() => { if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1); }}>
          <Text style={styles.navBtn}>{rtl ? "›" : "‹"}</Text>
        </TouchableOpacity>
        <Text style={[styles.monthLabel, rtl && styles.rtlText]}>{monthName} {year}</Text>
        <TouchableOpacity onPress={() => { if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1); }}>
          <Text style={styles.navBtn}>{rtl ? "‹" : "›"}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={[styles.sub, rtl && styles.rtlText]}>{translate(settings.language, "mood_map")}</Text>
        <View style={[styles.weekRow, rtl && { flexDirection: "row-reverse" }]}>
          {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((w) => (
            <Text key={w} style={styles.weekDay}>{translate(settings.language, `weekday_${w}`)}</Text>
          ))}
        </View>
        <View style={[styles.grid, rtl && { flexDirection: "row-reverse" }]}>
          {cells.map((d, i) => {
            if (d === null) return <View key={i} style={styles.cell} />;
            const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const entry = logs[key];
            const mood = entry?.moods?.[0];
            return (
              <View key={i} style={styles.cell}>
                <Text style={styles.dayNum}>{d}</Text>
                {settings.lastPeriodStart ? <View style={[styles.dot, { backgroundColor: phaseColorForDate(key, settings.lastPeriodStart, settings.cycleLength, settings.periodLength), width: mood ? 10 : 5, height: mood ? 10 : 5, opacity: mood ? 1 : 0.45 }]} /> : null}
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={[styles.sub, rtl && styles.rtlText]}>{monthLogs.length} {loggedDaysLabel(settings.language, monthLogs.length, translate(settings.language, "logged_days"))}</Text>
        {moodList.length === 0 ? (
          <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, "no_mood_data")}</Text>
        ) : (
          moodList.map(([mood, count]) => (
            <View key={mood} style={[styles.row, rtl && { flexDirection: "row-reverse" }]}>
              <Text style={[styles.body, rtl && styles.rtlText]}>{translateOption(settings.language, mood)}</Text>
              <View style={[styles.bar, { width: Math.max(8, count * 12), backgroundColor: "#C97B96" }]} />
              <Text style={styles.body}>{count}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={[styles.sub, rtl && styles.rtlText]}>{translate(settings.language, "nav_pillars")}</Text>
        {([
          ["movement", movementDays],
          ["mind", mindDays],
          ["nourishment", nourishmentDays],
        ] as const).map(([key, count]) => (
          <View key={key} style={[styles.row, rtl && { flexDirection: "row-reverse" }]}>
            <Text style={[styles.body, rtl && styles.rtlText, { flex: 1 }]}>{translate(settings.language, key)}</Text>
            <Text style={[styles.body, { fontFamily: FONT_BOLD, color: "#2E1A24" }]}>{count}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={[styles.sub, rtl && styles.rtlText]}>{translate(settings.language, "phase_colours")}</Text>
        <View style={[{ flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" }, rtl && { flexDirection: "row-reverse" }]}>
          {Object.entries(PHASE_COLORS).map(([p, c]) => (
            <View key={p} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c }} />
              <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, p)}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: FONT_HEADING, marginTop: 5, marginBottom: 18 },
  navRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  navBtn: { fontSize: 24, color: "#C97B96", paddingHorizontal: 12 },
  monthLabel: { color: "#2E1A24", fontFamily: FONT_BOLD, fontSize: 16 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 18, marginBottom: 12 },
  weekRow: { flexDirection: "row", marginBottom: 6 },
  weekDay: { flex: 1, textAlign: "center", color: "#a8788c", fontFamily: FONT_MEDIUM, fontSize: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.28%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  dayNum: { color: "#2E1A24", fontFamily: FONT_BODY, fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  sub: { color: "#2E1A24", fontFamily: FONT_BOLD, fontSize: 14, marginBottom: 8 },
  body: { color: "#8e7480", fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  bar: { height: 8, borderRadius: 4 },
});