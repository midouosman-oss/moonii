import React, { useMemo, useState } from "react";
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate } from "@/lib/i18n";

const COLORS: Record<Phase, string> = {
  menstrual: "#C97B96",
  follicular: "#D4906A",
  ovulatory: "#72AA5A",
  luteal: "#9272C4",
};

const PHASES: Phase[] = ["menstrual", "follicular", "ovulatory", "luteal"];

function phaseForDay(day: number, cycleLength: number, periodLength: number): Phase {
  const ovulationStart = Math.max(periodLength + 1, Math.floor(cycleLength / 2));
  if (day <= periodLength) return "menstrual";
  if (day < ovulationStart) return "follicular";
  if (day < Math.min(cycleLength + 1, ovulationStart + 3)) return "ovulatory";
  return "luteal";
}

function phaseRange(phase: Phase, cycleLength: number, periodLength: number) {
  const ovulationStart = Math.max(periodLength + 1, Math.floor(cycleLength / 2));
  const ranges: Record<Phase, [number, number]> = {
    menstrual: [1, Math.min(periodLength, cycleLength)],
    follicular: [Math.min(periodLength + 1, cycleLength), Math.max(Math.min(ovulationStart - 1, cycleLength), periodLength + 1)],
    ovulatory: [ovulationStart, Math.min(cycleLength, ovulationStart + 2)],
    luteal: [Math.min(cycleLength, ovulationStart + 3), cycleLength],
  };
  return ranges[phase];
}

function dateForCycleDay(startDate: string | null, day: number): Date | null {
  if (!startDate) return null;
  const start = new Date(startDate + "T00:00:00");
  if (Number.isNaN(start.getTime())) return null;
  start.setDate(start.getDate() + day - 1);
  return start;
}

export default function CycleScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings, currentPhase, cycleDay, getAllLogs } = useCycle();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const cycleLength = settings.cycleLength;
  const periodLength = settings.periodLength;
  const activeDay = selectedDay ?? cycleDay;
  const activePhase = phaseForDay(activeDay, cycleLength, periodLength);
  const activeColor = COLORS[activePhase];
  const phaseDays = phaseRange(activePhase, cycleLength, periodLength);
  const selectedDate = dateForCycleDay(settings.lastPeriodStart, activeDay);
  const selectedDateLabel = selectedDate
    ? selectedDate.toLocaleDateString(settings.language || undefined, { weekday: "long", day: "numeric", month: "long" })
    : "";
  const reportLogs = getAllLogs();
  const reportDays = Object.keys(reportLogs).length;
  const reportNotes = Object.values(reportLogs).filter((entry) => !!entry.notes?.trim()).length;
  const nextPeriod = dateForCycleDay(settings.lastPeriodStart, cycleLength + 1);
  const nextPeriodLabel = nextPeriod
    ? nextPeriod.toLocaleDateString(settings.language || undefined, { day: "numeric", month: "long", year: "numeric" })
    : translate(settings.language, "add_period_profile");

  const dayNumbers = useMemo(
    () => Array.from({ length: cycleLength }, (_, index) => index + 1),
    [cycleLength]
  );

  const selectPhase = (phase: Phase) => {
    const [start, end] = phaseRange(phase, cycleLength, periodLength);
    setSelectedDay(Math.max(start, Math.min(end, cycleDay)));
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: 36 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>MOONII</Text>
      <Text style={styles.heading}>{translate(settings.language, "your_cycle")}</Text>

      <View style={styles.wheelCard}>
        <View style={styles.wheel}>
          <View style={styles.wheelTrack} />
          {PHASES.map((phase, index) => {
            const positions = [
              styles.wheelTop,
              styles.wheelRight,
              styles.wheelBottom,
              styles.wheelLeft,
            ];
            const isActive = activePhase === phase;
            return (
              <Pressable
                key={phase}
                accessibilityRole="button"
                accessibilityLabel={translate(settings.language, phase)}
                accessibilityState={{ selected: isActive }}
                onPress={() => selectPhase(phase)}
                style={[
                  styles.wheelNode,
                  positions[index],
                  { backgroundColor: COLORS[phase], borderColor: isActive ? "#3A2030" : "#fff" },
                  isActive && styles.wheelNodeActive,
                ]}
              />
            );
          })}
          <View style={styles.wheelCenter}>
            <Text style={[styles.wheelDay, { color: activeColor }]}>{activeDay}</Text>
            <Text style={styles.wheelDayLabel}>{translate(settings.language, "day_of_cycle")}</Text>
            <Text style={[styles.wheelPhase, { color: activeColor }]}>
              {translate(settings.language, activePhase)}
            </Text>
          </View>
        </View>
        <Text style={styles.wheelDate}>{selectedDateLabel || translate(settings.language, "cycle_meta", { cycleLength, periodLength })}</Text>
        <Text style={styles.wheelHint}>
          {translate(settings.language, "cycle_day_description", { day: activeDay })}
        </Text>
      </View>

      <Text style={styles.sectionLabel}>{translate(settings.language, "current_phase")}</Text>
      <View style={styles.phaseTabs}>
        {PHASES.map((phase) => {
          const isActive = activePhase === phase;
          return (
            <Pressable
              key={phase}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => selectPhase(phase)}
              style={[
                styles.phaseTab,
                isActive && { backgroundColor: COLORS[phase] + "20", borderColor: COLORS[phase] },
              ]}
            >
              <View style={[styles.phaseDot, { backgroundColor: COLORS[phase] }]} />
              <Text style={[styles.phaseTabText, isActive && { color: COLORS[phase] }]}>
                {translate(settings.language, phase)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.daysCard}>
        <View style={styles.daysHeader}>
          <Text style={styles.cardLabel}>{translate(settings.language, "cycle_history")}</Text>
          <Text style={styles.daysCount}>{cycleLength} {translate(settings.language, "days_unit")}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysRow}>
          {dayNumbers.map((day) => {
            const dayPhase = phaseForDay(day, cycleLength, periodLength);
            const isSelected = day === activeDay;
            const isToday = day === cycleDay;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={`${translate(settings.language, "day_of_cycle")} ${day}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedDay(day)}
                style={[
                  styles.dayButton,
                  isSelected && { backgroundColor: COLORS[dayPhase], borderColor: COLORS[dayPhase] },
                  !isSelected && isToday && { borderColor: COLORS[dayPhase], borderWidth: 1.5 },
                ]}
              >
                <Text style={[styles.dayNumber, isSelected && styles.dayNumberSelected]}>{day}</Text>
                <View style={[styles.dayDot, { backgroundColor: isSelected ? "#fff" : COLORS[dayPhase] }]} />
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.cardLabel}>{translate(settings.language, "next_period_estimate")}</Text>
        <Text style={styles.cardTitle}>{nextPeriodLabel}</Text>
        <Text style={styles.body}>{translate(settings.language, "next_period_description")}</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.cardLabel}>{translate(settings.language, "reports")}</Text>
        <Text style={styles.cardTitle}>{translate(settings.language, "cycle_history")}</Text>
        <Text style={styles.body}>{translate(settings.language, "report_summary", { days: reportDays, notes: reportNotes })}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  content: { paddingHorizontal: 22 },
  eyebrow: { color: "#c0a0b0", letterSpacing: 3, fontSize: 10, fontFamily: "DMSans_700Bold" },
  heading: { color: "#1a1015", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 22 },
  wheelCard: { backgroundColor: "#fff", borderRadius: 24, padding: 22, alignItems: "center", marginBottom: 22 },
  wheel: { width: 244, height: 244, alignItems: "center", justifyContent: "center" },
  wheelTrack: { position: "absolute", width: 218, height: 218, borderRadius: 109, borderWidth: 13, borderColor: "#f3e9ed" },
  wheelCenter: { width: 158, height: 158, borderRadius: 79, backgroundColor: "#fffaf9", alignItems: "center", justifyContent: "center" },
  wheelDay: { fontSize: 64, lineHeight: 72, fontFamily: "CormorantGaramond_300Light_Italic" },
  wheelDayLabel: { color: "#b09aa5", fontSize: 9, letterSpacing: 1.5, fontFamily: "DMSans_700Bold", textAlign: "center" },
  wheelPhase: { fontFamily: "DMSans_700Bold", fontSize: 13, marginTop: 7 },
  wheelNode: { position: "absolute", width: 25, height: 25, borderRadius: 13, borderWidth: 3 },
  wheelNodeActive: { width: 33, height: 33, borderRadius: 17, zIndex: 2 },
  wheelTop: { top: 0, left: 105 },
  wheelRight: { right: 0, top: 105 },
  wheelBottom: { bottom: 0, left: 105 },
  wheelLeft: { left: 0, top: 105 },
  wheelDate: { color: "#3a2030", fontFamily: "DMSans_700Bold", fontSize: 13, marginTop: 14, textAlign: "center" },
  wheelHint: { color: "#8e7480", fontFamily: "DMSans_400Regular", fontSize: 12, lineHeight: 19, textAlign: "center", marginTop: 7 },
  sectionLabel: { color: "#c0a0b0", fontFamily: "DMSans_700Bold", fontSize: 9, letterSpacing: 2, marginBottom: 10 },
  phaseTabs: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  phaseTab: { flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 18, borderWidth: 1, borderColor: "#f0e2e8", backgroundColor: "#fff", paddingHorizontal: 11, paddingVertical: 10 },
  phaseDot: { width: 7, height: 7, borderRadius: 4 },
  phaseTabText: { color: "#8e7480", fontFamily: "DMSans_500Medium", fontSize: 11 },
  daysCard: { backgroundColor: "#fff", borderRadius: 20, paddingVertical: 17, marginBottom: 15 },
  daysHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 18, marginBottom: 13 },
  cardLabel: { color: "#c0a0b0", fontFamily: "DMSans_700Bold", fontSize: 9, letterSpacing: 1.5 },
  daysCount: { color: "#a8788c", fontFamily: "DMSans_500Medium", fontSize: 11 },
  daysRow: { paddingHorizontal: 14, gap: 7 },
  dayButton: { width: 34, height: 46, borderRadius: 17, borderWidth: 1, borderColor: "transparent", backgroundColor: "#fffaf9", alignItems: "center", justifyContent: "center" },
  dayNumber: { color: "#6f5964", fontFamily: "DMSans_500Medium", fontSize: 12 },
  dayNumberSelected: { color: "#fff", fontFamily: "DMSans_700Bold" },
  dayDot: { width: 4, height: 4, borderRadius: 2, marginTop: 5 },
  infoCard: { backgroundColor: "#fff", borderRadius: 20, padding: 20, marginBottom: 14 },
  cardTitle: { color: "#3a2030", fontFamily: "DMSans_700Bold", fontSize: 18, marginTop: 9 },
  body: { color: "#8e7480", fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 21, marginTop: 8 },
});
