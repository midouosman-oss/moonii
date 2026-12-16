import { GLASS_SURFACE, PHASE_THEME } from "@/lib/phaseTheme";
import LoadingState from "@/components/LoadingState";
import { BASE_THEME } from "@/lib/phaseTheme";
import React, { useState } from "react";
import { ScrollView, Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translate, translateOption, isRTL } from "@/lib/i18n";
import BrandLockup from "@/components/BrandLockup";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";
import { loggedDaysLabel } from "@/lib/plural";
import { localDateKey, PHASE_COLORS, cycleDayForDate, phaseForCycleDay, countsForValues, moodLabel } from "@/lib/cycleCalendar";
import { completionLabel } from "@/lib/mooniiCompletionLabels";
import MoodFace from "@/components/MoodFace";

function daysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function firstDayMonday(y: number, m: number) { const d = new Date(y, m, 1).getDay(); return (d + 6) % 7; }

function phaseColorForDate(dateKey:string,anchor:string|null,cycleLength:number,periodLength:number):string|null{
  const day=cycleDayForDate(dateKey,anchor,cycleLength);
  return day===null?null:PHASE_COLORS[phaseForCycleDay(day,cycleLength,periodLength)];
}
const ENERGY = ["Very low","Low","Medium","High","Very high"];
const SLEEP = ["Poor","Broken","OK","Good","Great"];
export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { currentPhase, ready, hasOnboarded, settings, getAllLogs } = useCycle();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const rtl = isRTL(settings.language);
  const logs = getAllLogs();
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthLogs = Object.entries(logs).filter(([d]) => d.startsWith(prefix));

  // B4: estimated phase dots only between the start of tracking (earliest of
  // the recorded period start and the first log) and today — never for
  // future days or days before the user started.
  const todayKey = localDateKey();
  const trackingStart = [settings.lastPeriodStart, ...Object.keys(logs)].filter((d): d is string => !!d).sort()[0] ?? todayKey;
  const moodCounts: Record<string, number> = {};
  for (const [, entry] of monthLogs) for (const m of entry.moods ?? []) moodCounts[m] = (moodCounts[m] ?? 0) + 1;
  const moodList = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
  const movementDays = monthLogs.filter(([, entry]) => (entry.movement ?? []).length > 0).length;
  const moodOrSleepDays = monthLogs.filter(([, entry]) => (entry.moods ?? []).length > 0 || !!entry.sleep).length;
  const nourishmentDays = monthLogs.filter(([, entry]) => (entry.nourishment ?? []).length > 0).length;

  const totalDays = daysInMonth(year, month);
  const offset = firstDayMonday(year, month);
  const cells: (number | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthName = translate(settings.language, `month_${month}`);
  const c=(key:Parameters<typeof completionLabel>[1])=>completionLabel(settings.language,key);
  const energyCounts=countsForValues(monthLogs.map(([,entry])=>entry.energy),[1,2,3,4,5]);
  const sleepCounts=countsForValues(monthLogs.map(([,entry])=>entry.sleep),SLEEP);
  const number=(value:number)=>value.toLocaleString(settings.language);

  return (
    <ScrollView style={[styles.screen,{backgroundColor:PHASE_THEME[currentPhase].bg}]} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]}>
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(settings.language, "reports")}</Text>

      <View style={[styles.navRow,rtl&&{flexDirection:"row-reverse"}]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={c("previousMonth")} onPress={() => { if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1); }}>
          <Text style={[styles.navBtn,{color:PHASE_THEME[currentPhase].ink}]}>{rtl ? "›" : "‹"}</Text>
        </TouchableOpacity>
        <Text style={[styles.monthLabel, rtl && styles.rtlText]}>{monthName} {year}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={c("nextMonth")} onPress={() => { if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1); }}>
          <Text style={[styles.navBtn,{color:PHASE_THEME[currentPhase].ink}]}>{rtl ? "‹" : "›"}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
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
            const inRange = key >= trackingStart && key <= todayKey;
            const phaseColor=inRange?phaseColorForDate(key,settings.lastPeriodStart,settings.cycleLength,settings.periodLength):null;
            return (
              <View key={i} style={styles.cell}>
                <Text style={styles.dayNum}>{number(d)}</Text>
                {mood?<MoodFace mood={mood} size={19} color={BASE_THEME.dark}/>:<View style={{height:19}}/>}
                {phaseColor?<View testID={`report-dot-${key}`} style={[styles.dot,{backgroundColor:phaseColor,opacity:0.8}]}/>:null}
              </View>
            );
          })}
        </View>
        <Text style={[styles.note, rtl && styles.rtlText]}>{translate(settings.language, "report_estimate_note")}</Text>
      </View>

      <View style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
        <Text style={[styles.sub, rtl && styles.rtlText]}>{monthLogs.length} {loggedDaysLabel(settings.language, monthLogs.length, translate(settings.language, "logged_days"))}</Text>
        {moodList.length === 0 ? (
          <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, "no_mood_data")}</Text>
        ) : (
          moodList.map(([mood, count]) => (
            <View key={mood} style={[styles.row, rtl && { flexDirection: "row-reverse" }]}>
              <Text style={[styles.body, rtl && styles.rtlText]}>{translateOption(settings.language, moodLabel(mood))}</Text>
              <View style={{flex:1,alignItems:rtl?"flex-end":"flex-start"}}><View style={[styles.bar, { width: `${Math.min(100,count/Math.max(1,monthLogs.length)*100)}%`, backgroundColor: PHASE_THEME[currentPhase].accent }]} /></View>
              <Text style={styles.body}>{number(count)}</Text>
            </View>
          ))
        )}
      </View>

      {([{key:"energy",rows:energyCounts.map(r=>({label:ENERGY[r.value-1],count:r.count}))},{key:"sleep",rows:sleepCounts.map(r=>({label:r.value,count:r.count}))}]).map(group=><View key={group.key} testID={`report-${group.key}`} style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
        <Text style={[styles.sub,rtl&&styles.rtlText]}>{translate(settings.language,group.key)}</Text>
        {group.rows.length===0?<Text style={[styles.body,rtl&&styles.rtlText]}>{c("empty")}</Text>:group.rows.map(r=><View key={r.label} style={[styles.row,rtl&&{flexDirection:"row-reverse"}]}>
          <Text style={[styles.body,rtl&&styles.rtlText,{flex:1}]}>{translateOption(settings.language,r.label)}</Text>
          <View style={{flex:1,alignItems:rtl?"flex-end":"flex-start"}}><View style={[styles.bar,{backgroundColor:PHASE_THEME[currentPhase].accent,width:`${r.count/Math.max(1,monthLogs.length)*100}%`}]}/></View>
          <Text style={styles.body}>{number(r.count)}</Text>
        </View>)}
      </View>)}
      <View style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
        <Text style={[styles.sub, rtl && styles.rtlText]}>{translate(settings.language, "nav_pillars")}</Text>
        {([
          ["movement", movementDays],
          ["mood_sleep_days", moodOrSleepDays],
          ["nourishment", nourishmentDays],
        ] as const).map(([key, count]) => (
          <View key={key} style={[styles.row, rtl && { flexDirection: "row-reverse" }]}>
            <Text style={[styles.body, rtl && styles.rtlText, { flex: 1 }]}>{translate(settings.language, key)}</Text>
            <Text style={[styles.body, { fontFamily: FONT_BOLD, color: BASE_THEME.dark }]}>{count}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
        <Text style={[styles.sub, rtl && styles.rtlText]}>{translate(settings.language, "phase_colours")} · {c("estimated")}</Text>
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
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  heading: { color: BASE_THEME.dark, fontSize: 26, fontFamily: FONT_HEADING, fontWeight: "300", lineHeight: 31, marginTop: 5, marginBottom: 14 },
  navRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  navBtn: { fontSize: 24, color: BASE_THEME.ink, paddingHorizontal: 12 },
  monthLabel: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 16 },
  card: { ...GLASS_SURFACE, backgroundColor: BASE_THEME.card, borderRadius: 22, padding: 20, marginBottom: 12, borderWidth: 1, borderColor: BASE_THEME.border },
  weekRow: { flexDirection: "row", marginBottom: 6 },
  weekDay: { flex: 1, textAlign: "center", color: BASE_THEME.muted, fontFamily: FONT_MEDIUM, fontSize: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.28%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  dayNum: { color: BASE_THEME.dark, fontFamily: FONT_BODY, fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  note: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 11, lineHeight: 16, marginTop: 10 },
  sub: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 14, marginBottom: 8 },
  body: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  bar: { height: 8, borderRadius: 4 },
});