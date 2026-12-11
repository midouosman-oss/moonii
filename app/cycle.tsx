import React, { useState, useRef, useCallback } from "react";
import BrandLockup from "@/components/BrandLockup";
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Easing,
  Platform,
  type GestureResponderEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import Svg, { Circle } from "react-native-svg";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM, labelTracking } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";
import { daysUnit } from "@/lib/plural";

const COLORS: Record<Phase, string> = {
  menstrual: "#C97B96",
  follicular: "#D4906A",
  ovulatory: "#72AA5A",
  luteal: "#9272C4",
};

const PHASES: Phase[] = ["menstrual", "follicular", "ovulatory", "luteal"];

// ─── Cycle wheel ring (SVG) ──────────────────────────────────────────────────
// Same real-SVG ring as the Home wheel (see app/index.tsx): a pale track
// circle plus one quarter-arc per phase. Ring centreline radius = 98
// (track outer radius 107 minus half the 18px stroke). The old
// quadrant-clip technique rendered broken on web and is gone.
const WHEEL_SIZE = 244;
const WHEEL_R = 98;
const WHEEL_C = 2 * Math.PI * WHEEL_R;
const WHEEL_ARC_OFFSET: Record<Phase, number> = {
  ovulatory: 0,
  luteal: -WHEEL_C / 4,
  menstrual: -WHEEL_C / 2,
  follicular: (-3 * WHEEL_C) / 4,
};

function phaseForDay(day: number, cycleLength: number, periodLength: number): Phase {
  const ovulationStart = Math.floor(cycleLength / 2);
  if (day <= periodLength) return "menstrual";
  if (day < ovulationStart) return "follicular";
  if (day < Math.min(cycleLength + 1, ovulationStart + 3)) return "ovulatory";
  return "luteal";
}

function phaseDays(phase: Phase, cycleLength: number, periodLength: number): number[] {
  return Array.from({ length: cycleLength }, (_, index) => index + 1)
    .filter((day) => phaseForDay(day, cycleLength, periodLength) === phase);
}

function dateForCurrentCycleDay(cycleDay: number, day: number): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cycleStart = new Date(today);
  cycleStart.setDate(cycleStart.getDate() - (cycleDay - 1));
  cycleStart.setDate(cycleStart.getDate() + day - 1);
  return cycleStart;
}

function nextPeriodDate(cycleDay: number, cycleLength: number): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cycleStart = new Date(today);
  cycleStart.setDate(cycleStart.getDate() - (cycleDay - 1));
  cycleStart.setDate(cycleStart.getDate() + cycleLength);
  return cycleStart;
}

export default function CycleScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, currentPhase, cycleDay, getAllLogs } = useCycle();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // Wheel interactivity (same as Home): hovering the wheel grows it slightly;
  // hovering a phase tab — or tapping an arc — previews that phase (its arc
  // thickens, the others dim, the centre shows its name). Tap on a tab or an
  // arc selects the phase's nearest day.
  const [hoveredPhase, setHoveredPhase] = useState<Phase | null>(null);
  const wheelScale = useRef(new Animated.Value(1)).current;
  const animateWheel = useCallback((to: number) => {
    Animated.timing(wheelScale, {
      toValue: to,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [wheelScale]);

  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const cycleLength = settings.cycleLength;
  const periodLength = settings.periodLength;
  const rtl = isRTL(settings.language);
  const activeDay = selectedDay ?? cycleDay;
  const activePhase = phaseForDay(activeDay, cycleLength, periodLength);
  const activeColor = COLORS[activePhase];
  // Phase shown on the wheel: the hovered one while previewing, otherwise
  // the phase of the selected day.
  const shownPhase = hoveredPhase ?? activePhase;
  const shownColor = COLORS[shownPhase];
  const selectedDate = dateForCurrentCycleDay(cycleDay, activeDay);
  const selectedDateLabel = selectedDate
    ? selectedDate.toLocaleDateString(settings.language || undefined, { weekday: "long", day: "numeric", month: "long" })
    : "";
  const reportLogs = getAllLogs();
  const reportDays = Object.keys(reportLogs).length;
  const reportNotes = Object.values(reportLogs).filter((entry) => !!entry.notes?.trim()).length;
  const nextPeriod = nextPeriodDate(cycleDay, cycleLength);
  const nextPeriodLabel = nextPeriod.toLocaleDateString(settings.language || undefined, { day: "numeric", month: "long", year: "numeric" });

  const dayNumbers = Array.from({ length: cycleLength }, (_, index) => index + 1);

  const selectPhase = (phase: Phase) => {
    const availableDays = phaseDays(phase, cycleLength, periodLength);
    if (!availableDays.length) return;
    const nearestDay = availableDays.reduce((nearest, day) =>
      Math.abs(day - cycleDay) < Math.abs(nearest - cycleDay) ? day : nearest
    , availableDays[0]);
    setSelectedDay(nearestDay);
  };

  // Tap/click on a wheel arc selects that phase. The Circle onPress below
  // only fires on native: on web react-native-svg wires it through the RN
  // responder system, which never reaches raw <circle> elements, so a mouse
  // click on an arc would do nothing. The wrapping Pressable DOES receive
  // web clicks (they bubble up from the SVG), so resolve the tapped quadrant
  // from the press coordinates here. Taps on the centre disc or outside the
  // ring are ignored. Arc angles are clockwise from 3 o'clock (y points
  // down): 0–90° ovulatory (bottom-right), 90–180° luteal (bottom-left),
  // 180–270° menstrual (top-left), 270–360° follicular (top-right).
  // Coordinate source differs by platform: on native the press event
  // carries locationX/locationY; on web the Pressable onPress event is a
  // DOM MouseEvent with NO locationX/locationY (reading them gives
  // undefined → NaN → the wrong phase), so derive the tap point from
  // clientX/clientY minus the wheel's on-screen rect instead.
  const wheelRef = useRef<View>(null);
  const handleWheelPress = (event: GestureResponderEvent) => {
    let x: number | undefined;
    let y: number | undefined;
    if (Platform.OS === "web") {
      const domEvent = event.nativeEvent as unknown as { clientX?: number; clientY?: number };
      const node = wheelRef.current as unknown as { getBoundingClientRect?: () => { left: number; top: number } } | null;
      const rect = node?.getBoundingClientRect?.();
      if (domEvent.clientX == null || domEvent.clientY == null || !rect) return;
      x = domEvent.clientX - rect.left;
      y = domEvent.clientY - rect.top;
    } else {
      x = event.nativeEvent.locationX;
      y = event.nativeEvent.locationY;
    }
    if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const dx = x - WHEEL_SIZE / 2;
    const dy = y - WHEEL_SIZE / 2;
    const radius = Math.hypot(dx, dy);
    if (radius < 70 || radius > 130) return;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const deg = angle < 0 ? angle + 360 : angle;
    const phase: Phase = deg < 90 ? "ovulatory" : deg < 180 ? "luteal" : deg < 270 ? "menstrual" : "follicular";
    selectPhase(phase);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: 36 },
        desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH),
        rtl && { direction: "rtl" },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(settings.language, "your_cycle")}</Text>

      <View style={styles.wheelCard}>
        <Pressable
          ref={wheelRef}
          testID="cycle-wheel"
          accessibilityRole="image"
          accessibilityLabel={translate(settings.language, "your_cycle")}
          onPress={handleWheelPress}
          onHoverIn={() => animateWheel(1.04)}
          onHoverOut={() => animateWheel(1)}
          style={styles.wheelPress}
        >
          <Animated.View style={[styles.wheel, { transform: [{ scale: wheelScale }] }]}>
            <Svg width={244} height={244} style={styles.wheelSvg}>
              <Circle cx={122} cy={122} r={WHEEL_R} fill="none" stroke="#F5E8EE" strokeWidth={18} />
              {PHASES.map((phase) => (
                <Circle
                  key={phase}
                  cx={122}
                  cy={122}
                  r={WHEEL_R}
                  fill="none"
                  stroke={COLORS[phase]}
                  strokeWidth={phase === shownPhase ? 23 : 18}
                  strokeLinecap="butt"
                  strokeDasharray={`${WHEEL_C / 4} ${(3 * WHEEL_C) / 4}`}
                  strokeDashoffset={WHEEL_ARC_OFFSET[phase]}
                  opacity={hoveredPhase && phase !== hoveredPhase ? 0.4 : 1}
                  // Native only: on web this never fires (see handleWheelPress).
                  onPress={() => selectPhase(phase)}
                />
              ))}
            </Svg>
            <View
              pointerEvents="none"
              style={[
                styles.wheelMarker,
                {
                  left: 122 + WHEEL_R * Math.cos(((activeDay - 1) / cycleLength) * Math.PI * 2 - Math.PI / 2) - 4,
                  top: 122 + WHEEL_R * Math.sin(((activeDay - 1) / cycleLength) * Math.PI * 2 - Math.PI / 2) - 4,
                },
              ]}
            />
            <View style={styles.wheelCenter}>
              <Text style={[styles.wheelDay, { color: shownColor }]}>{activeDay}</Text>
              <Text style={styles.wheelDayLabel}>{translate(settings.language, "day_of_cycle")}</Text>
              <Text style={[styles.wheelPhase, { color: shownColor }]}>
                {translate(settings.language, shownPhase)}
              </Text>
            </View>
          </Animated.View>
        </Pressable>
        <Text style={[styles.wheelDate, rtl && styles.rtlText]}>{selectedDateLabel || translate(settings.language, "cycle_meta", { cycleLength, periodLength })}</Text>
        <Text style={[styles.wheelHint, rtl && styles.rtlText]}>
          {translate(settings.language, "cycle_day_description", { day: activeDay })}
        </Text>
      </View>

      <Text style={[styles.sectionLabel, labelTracking(settings.language), rtl && styles.rtlText]}>{translate(settings.language, "current_phase")}</Text>
      <View style={styles.phaseTabs}>
        {PHASES.map((phase) => {
          const isActive = activePhase === phase;
          return (
            <Pressable
              key={phase}
              testID={`cycle-phase-tab-${phase}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              disabled={phaseDays(phase, cycleLength, periodLength).length === 0}
              onPress={() => selectPhase(phase)}
              onHoverIn={() => setHoveredPhase(phase)}
              onHoverOut={() => setHoveredPhase(null)}
              style={[
                styles.phaseTab,
                (isActive || hoveredPhase === phase) && { backgroundColor: COLORS[phase] + "20", borderColor: COLORS[phase] },
              ]}
            >
              <View style={[styles.phaseDot, { backgroundColor: COLORS[phase] }]} />
              <Text style={[styles.phaseTabText, (isActive || hoveredPhase === phase) && { color: COLORS[phase] }, phaseDays(phase, cycleLength, periodLength).length === 0 && styles.phaseTabDisabled]}>
                {translate(settings.language, phase)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.daysCard}>
        <View style={styles.daysHeader}>
          <Text style={[styles.cardLabel, rtl && styles.rtlText]}>{translate(settings.language, "cycle_history")}</Text>
          <Text style={[styles.daysCount, rtl && styles.rtlText]}>{cycleLength} {daysUnit(settings.language, cycleLength, translate(settings.language, "days_unit"))}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.daysRow, rtl && { direction: "rtl" }]}>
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
        <Text style={[styles.cardLabel, rtl && styles.rtlText]}>{translate(settings.language, "next_period_estimate")}</Text>
        <Text style={[styles.cardTitle, rtl && styles.rtlText]}>{nextPeriodLabel}</Text>
        <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, "next_period_description")}</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={[styles.cardLabel, rtl && styles.rtlText]}>{translate(settings.language, "reports")}</Text>
        <Text style={[styles.cardTitle, rtl && styles.rtlText]}>{translate(settings.language, "cycle_history")}</Text>
        <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, "report_summary", { days: reportDays, notes: reportNotes })}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  content: { paddingHorizontal: 22 },
  eyebrow: { color: "#c0a0b0", letterSpacing: 3, fontSize: 10, fontFamily: FONT_BOLD },
  heading: { color: "#1A0E14", fontSize: 32, fontFamily: FONT_HEADING, marginTop: 5, marginBottom: 22 },
  wheelCard: { backgroundColor: "#fff", borderRadius: 24, padding: 22, alignItems: "center", marginBottom: 22 },
  wheelPress: { width: 244, height: 244 },
  wheel: { width: 244, height: 244, alignItems: "center", justifyContent: "center" },
  wheelSvg: { position: "absolute" },
  wheelMarker: { position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: "#1A0E14", borderWidth: 2, borderColor: "#fff", zIndex: 3 },
  wheelCenter: { width: 160, height: 160, borderRadius: 80, backgroundColor: "#FDF6F4", alignItems: "center", justifyContent: "center" },
  wheelDay: { fontSize: 64, lineHeight: 72, fontFamily: FONT_HEADING },
  wheelDayLabel: { color: "#b09aa5", fontSize: 9, letterSpacing: 1.5, fontFamily: FONT_BOLD, textAlign: "center" },
  wheelPhase: { fontFamily: FONT_BOLD, fontSize: 13, marginTop: 7 },
  wheelDate: { color: "#2E1A24", fontFamily: FONT_BOLD, fontSize: 13, marginTop: 14, textAlign: "center" },
  wheelHint: { color: "#8e7480", fontFamily: FONT_BODY, fontSize: 12, lineHeight: 19, textAlign: "center", marginTop: 7 },
  sectionLabel: { color: "#c0a0b0", fontFamily: FONT_BOLD, fontSize: 9, letterSpacing: 2, marginBottom: 10 },
  phaseTabs: { flexDirection: "row", gap: 6, marginBottom: 20 },
  phaseTab: { flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5, borderRadius: 13, borderWidth: 1, borderColor: "#f0e2e8", backgroundColor: "#fff", paddingHorizontal: 3, paddingVertical: 10 },
  phaseDot: { width: 7, height: 7, borderRadius: 4 },
  phaseTabText: { color: "#8e7480", fontFamily: FONT_MEDIUM, fontSize: 9, textAlign: "center" },
  phaseTabDisabled: { opacity: 0.35 },
  daysCard: { backgroundColor: "#fff", borderRadius: 20, paddingVertical: 17, marginBottom: 15 },
  daysHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 18, marginBottom: 13 },
  cardLabel: { color: "#c0a0b0", fontFamily: FONT_BOLD, fontSize: 9, letterSpacing: 1.5 },
  daysCount: { color: "#a8788c", fontFamily: FONT_MEDIUM, fontSize: 11 },
  daysRow: { paddingHorizontal: 14, gap: 7 },
  dayButton: { width: 34, height: 46, borderRadius: 17, borderWidth: 1, borderColor: "transparent", backgroundColor: "#FDF6F4", alignItems: "center", justifyContent: "center" },
  dayNumber: { color: "#6f5964", fontFamily: FONT_MEDIUM, fontSize: 12 },
  dayNumberSelected: { color: "#fff", fontFamily: FONT_BOLD },
  dayDot: { width: 4, height: 4, borderRadius: 2, marginTop: 5 },
  infoCard: { backgroundColor: "#fff", borderRadius: 20, padding: 20, marginBottom: 14 },
  cardTitle: { color: "#2E1A24", fontFamily: FONT_BOLD, fontSize: 18, marginTop: 9 },
  body: { color: "#8e7480", fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21, marginTop: 8 },
});
