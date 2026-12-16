import { BASE_THEME, GLASS_SURFACE, PHASE_THEME } from "@/lib/phaseTheme";
import LoadingState from "@/components/LoadingState";
import { PHASE_COLORS as SPEC_PHASE_COLORS } from "@/lib/cycleCalendar";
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
import { Redirect, useRouter } from "expo-router";
import { phaseForCycleDay as phaseForDay, phaseArc, phaseRange, cycleStartForDate, civilDay, localDateKey, formatCivilDay } from "@/lib/cycleCalendar";
import { completionLabel } from "@/lib/mooniiCompletionLabels";
import TipLibrary from "@/components/TipLibrary";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import Svg, { Circle } from "react-native-svg";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM, labelTracking } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";
import { daysUnit } from "@/lib/plural";

const COLORS: Record<Phase, string> = SPEC_PHASE_COLORS;

const PHASES: Phase[] = ["menstrual", "follicular", "ovulatory", "luteal"];

// ─── Cycle wheel ring (SVG) ──────────────────────────────────────────────────
// Same real-SVG ring as the Home wheel (see app/index.tsx): a pale track
// circle plus one quarter-arc per phase. Ring centreline radius = 98
// (track outer radius 107 minus half the 18px stroke). The old
// quadrant-clip technique rendered broken on web and is gone.
const WHEEL_SIZE = 244;
const WHEEL_R = 98;
const WHEEL_C = 2 * Math.PI * WHEEL_R;
function phaseDays(phase: Phase, cycleLength: number, periodLength: number): number[] {
  return Array.from({ length: cycleLength }, (_, index) => index + 1)
    .filter((day) => phaseForDay(day, cycleLength, periodLength) === phase);
}

export default function CycleScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, cycleDay, getAllLogs } = useCycle();
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [cycleOffset, setCycleOffset] = useState(0);
  const wheelRef = useRef<View>(null);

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

  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const cycleLength = settings.cycleLength;
  const periodLength = settings.periodLength;
  const rtl = isRTL(settings.language);
  const currentStart = cycleStartForDate(localDateKey(), settings.lastPeriodStart, cycleLength);
  const anchor = civilDay(settings.lastPeriodStart);
  const start = currentStart === null ? null : currentStart + cycleOffset * cycleLength;
  const activeDay = Math.min(cycleLength, selectedDay ?? (cycleOffset === 0 ? cycleDay : 1));
  const moveCycle = (offset: number) => { setCycleOffset(offset); setSelectedDay(null); setHoveredPhase(null); };
  const c = (key: Parameters<typeof completionLabel>[1]) => completionLabel(settings.language, key);
  const fmt = (day: number) => formatCivilDay(day, settings.language, {day:"numeric",month:"short",year:"numeric"});
  const activePhase = phaseForDay(activeDay, cycleLength, periodLength);
  const activeColor = COLORS[activePhase];
  // Phase shown on the wheel: the hovered one while previewing, otherwise
  // the phase of the selected day.
  const shownPhase = hoveredPhase ?? activePhase;
  const shownColor = COLORS[shownPhase];
  const selectedDate = start === null ? null : start + activeDay - 1;
  const selectedDateLabel = selectedDate === null ? "" : fmt(selectedDate);
  const reportLogs = getAllLogs();
  const reportDays = Object.keys(reportLogs).length;
  const reportNotes = Object.values(reportLogs).filter((entry) => !!entry.notes?.trim()).length;
  const nextPeriodLabel = currentStart === null ? translate(settings.language, "not_set") : fmt(currentStart + cycleLength);
  const dayNumbers = Array.from({ length: cycleLength }, (_, index) => index + 1);
  const firstWeekday = start === null ? 0 : (new Date(start * 86400000).getUTCDay() + 6) % 7;
  const dateCells: (number | null)[] = [...Array(firstWeekday).fill(null), ...dayNumbers];
  while (dateCells.length % 7 !== 0) dateCells.push(null);
  const weeks = Array.from({length: dateCells.length / 7}, (_, i) => dateCells.slice(i*7, i*7+7));

  const selectPhase = (phase: Phase) => {
    const availableDays = phaseDays(phase, cycleLength, periodLength);
    if (!availableDays.length) return;
    const nearestDay = availableDays.reduce((nearest, day) =>
      Math.abs(day - activeDay) < Math.abs(nearest - activeDay) ? day : nearest
    , availableDays[0]);
    setSelectedDay(nearestDay);
  };

  // Resolve the tapped day on the same proportional arc used for drawing.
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
    const degrees = (angle + 450) % 360;
    const day = Math.min(cycleLength, Math.floor(degrees / 360 * cycleLength) + 1);
    selectPhase(phaseForDay(day, cycleLength, periodLength));
  };

  return (
    <ScrollView
      style={[styles.screen,{backgroundColor:PHASE_THEME[shownPhase].bg}]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: 36 },
        desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH),
        null,
      ]}
      showsVerticalScrollIndicator={false}
    >
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(settings.language, "your_cycle")}</Text>

      <View style={[styles.navRow, rtl && {flexDirection:"row-reverse"}]}>
        <Pressable testID="cycle-previous" accessibilityRole="button" accessibilityLabel={c("previous")} disabled={start===null || cycleOffset<=-24} onPress={()=>moveCycle(cycleOffset-1)} style={[styles.navButton,{backgroundColor:PHASE_THEME[shownPhase].pill}]}><Text style={[styles.navArrow,{color:PHASE_THEME[shownPhase].dark}]}>{rtl?"›":"‹"}</Text></Pressable>
        <Pressable testID="cycle-current" accessibilityRole="button" onPress={()=>moveCycle(0)} style={{flex:1,alignItems:"center",paddingHorizontal:4}}>
          <Text style={[styles.cardTitle,{fontSize:14,marginTop:0,textAlign:"center"}]}>{start===null?translate(settings.language,"not_set"):`${fmt(start)} – ${fmt(start+cycleLength-1)}`}</Text>
          <Text style={[styles.wheelHint,{marginTop:3}]}>{cycleOffset===0?c("current"):c("estimated")}</Text>
        </Pressable>
        <Pressable testID="cycle-next" accessibilityRole="button" accessibilityLabel={c("next")} disabled={start===null || cycleOffset>=24} onPress={()=>moveCycle(cycleOffset+1)} style={[styles.navButton,{backgroundColor:PHASE_THEME[shownPhase].pill}]}><Text style={[styles.navArrow,{color:PHASE_THEME[shownPhase].dark}]}>{rtl?"‹":"›"}</Text></Pressable>
      </View>
      <View style={[styles.wheelCard,{backgroundColor:PHASE_THEME[shownPhase].card,shadowColor:PHASE_THEME[shownPhase].accent}]}>
        <Pressable
          ref={wheelRef}
          testID="cycle-wheel"
          accessibilityRole="button"
          accessibilityLabel={translate(settings.language, "your_cycle")}
          onPress={handleWheelPress}
          onHoverIn={() => animateWheel(1.04)}
          onHoverOut={() => animateWheel(1)}
          style={styles.wheelPress}
        >
          <Animated.View style={[styles.wheel, { transform: [{ scale: wheelScale }] }]}>
            <Svg width={244} height={244} style={styles.wheelSvg}>
              <Circle cx={122} cy={122} r={WHEEL_R} fill="none" stroke={PHASE_THEME[shownPhase].soft} strokeWidth={18} />
              {PHASES.filter(phase => phaseRange(phase, cycleLength, periodLength)).map((phase) => (
                <Circle
                  key={phase}
                  cx={122}
                  cy={122}
                  r={WHEEL_R}
                  fill="none"
                  stroke={COLORS[phase]}
                  strokeWidth={phase === shownPhase ? 23 : 18}
                  strokeLinecap="butt"
                  strokeDasharray={phaseArc(phase,cycleLength,periodLength,WHEEL_C).dasharray}
                  strokeDashoffset={phaseArc(phase,cycleLength,periodLength,WHEEL_C).dashoffset}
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
                  backgroundColor: PHASE_THEME[shownPhase].dark,
                  left: 122 + WHEEL_R * Math.cos(((activeDay - 1) / cycleLength) * Math.PI * 2 - Math.PI / 2) - 4,
                  top: 122 + WHEEL_R * Math.sin(((activeDay - 1) / cycleLength) * Math.PI * 2 - Math.PI / 2) - 4,
                },
              ]}
            />
            <View style={[styles.wheelCenter,{backgroundColor:PHASE_THEME[shownPhase].bg}]}>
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
          {selectedDate!==null && selectedDate===anchor ? c("recorded") : c("estimated")}
        </Text>
      </View>

      <Text style={[styles.sectionLabel, labelTracking(settings.language), rtl && styles.rtlText]}>{translate(settings.language, "phase")}</Text>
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
                { backgroundColor: (isActive || hoveredPhase === phase) ? PHASE_THEME[phase].pill : PHASE_THEME[shownPhase].card, borderColor: PHASE_THEME[phase].pill },
              ]}
            >
              <View style={[styles.phaseDot, { backgroundColor: COLORS[phase] }]} />
              <Text style={[styles.phaseTabText, (isActive || hoveredPhase === phase) && { color: PHASE_THEME[phase].ink }, phaseDays(phase, cycleLength, periodLength).length === 0 && styles.phaseTabDisabled]}>
                {translate(settings.language, phase)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.daysCard,{backgroundColor:PHASE_THEME[shownPhase].card,shadowColor:PHASE_THEME[shownPhase].accent}]}>
        <View style={styles.daysHeader}>
          <Text style={[styles.cardLabel, rtl && styles.rtlText]}>{translate(settings.language, "cycle_history")}</Text>
          <Text style={[styles.daysCount, rtl && styles.rtlText]}>{cycleLength} {daysUnit(settings.language, cycleLength, translate(settings.language, "days_unit"))}</Text>
        </View>
        <View style={[styles.weekRow,rtl && {flexDirection:"row-reverse"}]}>{["mon","tue","wed","thu","fri","sat","sun"].map(w=><Text key={w} style={styles.weekDay}>{translate(settings.language,`weekday_${w}`)}</Text>)}</View>
        {weeks.map((week,i)=><View key={i} style={[styles.weekRow,rtl&&{flexDirection:"row-reverse"}]}>
          {week.map((day,j)=>{
            if(day===null) return <View key={j} style={styles.calendarCell}/>;
            const p=phaseForDay(day,cycleLength,periodLength), selected=day===activeDay, recorded=start!==null&&start+day-1===anchor;
            const actualToday=cycleOffset===0&&day===cycleDay;
            return <Pressable key={j} testID={`cycle-day-${day}`} accessibilityRole="button" accessibilityState={{selected}} accessibilityLabel={`${start===null?day:fmt(start+day-1)} · ${translate(settings.language,p)} · ${recorded?c("recorded"):c("estimated")}`} onPress={()=>setSelectedDay(day)} style={styles.calendarCell}>
              <View style={[styles.calendarDay,{backgroundColor:selected?COLORS[p]+"55":COLORS[p]+"16",borderColor:actualToday?COLORS[p]:"transparent"}]}>
                <Text style={styles.dayNumber}>{start===null?day:new Date((start+day-1)*86400000).getUTCDate().toLocaleString(settings.language)}</Text>
                <View style={[styles.dayDot,{backgroundColor:COLORS[p],width:recorded?8:4,height:recorded?8:4}]}/>
              </View>
            </Pressable>;
          })}
        </View>)}
        <Text style={[styles.wheelHint,{paddingHorizontal:14}]}>{c("estimated")} · {c("recorded")}: {anchor===null?translate(settings.language,"not_set"):fmt(anchor)}</Text>
      </View>

      <View style={[styles.infoCard,{backgroundColor:PHASE_THEME[shownPhase].card,shadowColor:PHASE_THEME[shownPhase].accent}]}>
        <Text style={[styles.cardTitle,rtl&&styles.rtlText,{marginTop:0}]}>{translate(settings.language,`phase_desc_${activePhase}`)}</Text>
        <Text style={[styles.body,rtl&&styles.rtlText]}>{translate(settings.language,`insight_${activePhase}`)}</Text>
      </View>
      <TipLibrary phase={activePhase} region={settings.region} language={settings.language} compact />
      <Pressable accessibilityRole="button" onPress={()=>router.push("/profile")} style={[styles.infoCard,{backgroundColor:PHASE_THEME[shownPhase].card,shadowColor:PHASE_THEME[shownPhase].accent}]}><Text style={[styles.cardTitle,{marginTop:0},rtl&&styles.rtlText]}>{c("editCycle")} {rtl?"‹":"›"}</Text></Pressable>
      <View style={[styles.infoCard,{backgroundColor:PHASE_THEME[shownPhase].card,shadowColor:PHASE_THEME[shownPhase].accent}]}>
        <Text style={[styles.cardLabel, rtl && styles.rtlText]}>{translate(settings.language, "next_period_estimate")}</Text>
        <Text style={[styles.cardTitle, rtl && styles.rtlText]}>{nextPeriodLabel}</Text>
        <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, "next_period_description")}</Text>
      </View>

      <View style={[styles.infoCard,{backgroundColor:PHASE_THEME[shownPhase].card,shadowColor:PHASE_THEME[shownPhase].accent}]}>
        <Text style={[styles.cardLabel, rtl && styles.rtlText]}>{translate(settings.language, "reports")}</Text>
        <Text style={[styles.cardTitle, rtl && styles.rtlText]}>{translate(settings.language, "cycle_history")}</Text>
        <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, "report_summary", { days: reportDays, notes: reportNotes })}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  content: { paddingHorizontal: 22 },
  eyebrow: { color: BASE_THEME.muted, letterSpacing: 3, fontSize: 10, fontFamily: FONT_BOLD },
  heading: { color: BASE_THEME.dark, fontSize: 18, fontFamily: FONT_HEADING, fontWeight: "400", lineHeight: 23, marginTop: 5, marginBottom: 14 },
  navRow:{flexDirection:"row",alignItems:"center",marginBottom:16,gap:6},
  navButton:{width:44,height:44,alignItems:"center",justifyContent:"center",backgroundColor:BASE_THEME.soft,borderRadius:14},
  navArrow:{fontSize:25,color:BASE_THEME.dark},
  weekRow:{flexDirection:"row",paddingHorizontal:10,marginBottom:4},
  weekDay:{flex:1,textAlign:"center",fontFamily:FONT_MEDIUM,fontSize:10,color:BASE_THEME.muted},
  calendarCell:{flex:1,padding:2,minWidth:0},
  calendarDay:{minHeight:42,borderRadius:12,borderWidth:1.5,alignItems:"center",justifyContent:"center"},
  wheelCard: { ...GLASS_SURFACE,  shadowColor: BASE_THEME.accent, shadowOpacity: 0.16, shadowRadius: 36, shadowOffset: { width: 0, height: 8 }, elevation: 3, borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 28, padding: 24, alignItems: "center", marginBottom: 22 },
  wheelPress: { width: 244, height: 244 },
  wheel: { width: 244, height: 244, alignItems: "center", justifyContent: "center" },
  wheelSvg: { position: "absolute" },
  wheelMarker: { position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: BASE_THEME.dark, borderWidth: 2, borderColor: "#fff", zIndex: 3 },
  wheelCenter: { width: 160, height: 160, borderRadius: 80, backgroundColor: "transparent", alignItems: "center", justifyContent: "center" },
  wheelDay: { fontSize: 38, lineHeight: 42, fontFamily: FONT_HEADING, fontWeight: "300" },
  wheelDayLabel: { color: BASE_THEME.muted, fontSize: 9, letterSpacing: 1.5, fontFamily: FONT_BOLD, textAlign: "center" },
  wheelPhase: { fontFamily: FONT_BOLD, fontSize: 13, marginTop: 7 },
  wheelDate: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 13, marginTop: 14, textAlign: "center" },
  wheelHint: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 12, lineHeight: 19, textAlign: "center", marginTop: 7 },
  sectionLabel: { color: BASE_THEME.muted, fontFamily: FONT_BOLD, fontSize: 9, letterSpacing: 2, marginBottom: 10 },
  phaseTabs: { flexDirection: "row", gap: 6, marginBottom: 20 },
  phaseTab: { flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5, borderRadius: 13, borderWidth: 1, borderColor: BASE_THEME.pill, backgroundColor: "#fff", paddingHorizontal: 3, paddingVertical: 10 },
  phaseDot: { width: 7, height: 7, borderRadius: 4 },
  phaseTabText: { color: BASE_THEME.muted, fontFamily: FONT_MEDIUM, fontSize: 9, textAlign: "center" },
  phaseTabDisabled: { opacity: 0.35 },
  daysCard: { ...GLASS_SURFACE,  shadowColor: BASE_THEME.accent, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 2, borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 22, paddingVertical: 17, marginBottom: 15 },
  daysHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 18, marginBottom: 13 },
  cardLabel: { color: BASE_THEME.muted, fontFamily: FONT_BOLD, fontSize: 9, letterSpacing: 1.5 },
  daysCount: { color: BASE_THEME.muted, fontFamily: FONT_MEDIUM, fontSize: 11 },
  daysRow: { paddingHorizontal: 14, gap: 7 },
  dayButton: { width: 34, height: 46, borderRadius: 17, borderWidth: 1, borderColor: "transparent", backgroundColor: BASE_THEME.bg, alignItems: "center", justifyContent: "center" },
  dayNumber: { color: BASE_THEME.muted, fontFamily: FONT_MEDIUM, fontSize: 12 },
  dayNumberSelected: { color: "#fff", fontFamily: FONT_BOLD },
  dayDot: { width: 4, height: 4, borderRadius: 2, marginTop: 5 },
  infoCard: { ...GLASS_SURFACE,  shadowColor: BASE_THEME.accent, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 2, borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 22, padding: 20, marginBottom: 14 },
  cardTitle: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 18, marginTop: 9 },
  body: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21, marginTop: 8 },
});
