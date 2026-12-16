import { BASE_THEME, GLASS_SURFACE, PHASE_THEME } from "@/lib/phaseTheme";
import LoadingState from "@/components/LoadingState";
import { PHASE_COLORS as SPEC_PHASE_COLORS } from "@/lib/cycleCalendar";
import React from "react";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle, type Phase, type DailyLog } from "@/context/CycleContext";
import { translate, translateOption, isRTL } from "@/lib/i18n";
import { LogModal, ENERGY_LEVELS } from "@/app/index";
import { cycleDayForDate, phaseForCycleDay, moodLabel } from "@/lib/cycleCalendar";
import { completionLabel } from "@/lib/mooniiCompletionLabels";
import { onboardingText } from "@/lib/onboardingI18n";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";

function formatLogDate(date: string, language?: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  try {
    return parsed.toLocaleDateString(language || undefined, { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  } catch {
    return date;
  }
}

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, currentPhase, getAllLogs, getLog, saveLog, deleteLog } = useCycle();
  const [editingDate, setEditingDate] = React.useState<string | null>(null);
  // Entry awaiting delete confirmation. Alert.alert is a no-op on web
  // (react-native-web implements it as an empty function), so Delete did
  // nothing at all in the web build — the confirmation lives in the card.
  const [confirmingDate, setConfirmingDate] = React.useState<string | null>(null);
  const [deleting,setDeleting]=React.useState(false);
  const [deleteError,setDeleteError]=React.useState("");
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const phaseColors: Record<Phase, string> = SPEC_PHASE_COLORS;
  const day = editingDate ? cycleDayForDate(editingDate,settings.lastPeriodStart,settings.cycleLength) : null;
  const editPhase=day===null?currentPhase:phaseForCycleDay(day,settings.cycleLength,settings.periodLength);
  const handleSave = (data: DailyLog) => editingDate ? saveLog(editingDate,data) : Promise.resolve();
  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const rtl = isRTL(settings.language);
  const logs = Object.entries(getAllLogs()).sort(([a], [b]) => b.localeCompare(a));
  return (
    <ScrollView style={[styles.screen,{backgroundColor:PHASE_THEME[currentPhase].bg}]} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH), null]}>
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(settings.language, "daily_log")}</Text>
      <TouchableOpacity style={[styles.addButton,{backgroundColor:PHASE_THEME[currentPhase].ink,shadowColor:PHASE_THEME[currentPhase].accent}]} onPress={() => setEditingDate(today)}><Text style={[styles.addButtonText, rtl && styles.rtlText]}>{translate(settings.language, "today_log")}</Text></TouchableOpacity>
      {logs.length === 0 ? (
        <View style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}><Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'log_empty')}</Text></View>
      ) : logs.map(([date, entry]) => (
        <View key={date} style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
          <Text style={[styles.date, rtl && styles.rtlText]}>{formatLogDate(date, settings.language)}</Text>
          {entry.moods?.length ? <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'feeling')}: {entry.moods.map((v) => translateOption(settings.language, moodLabel(v))).join(", ")}</Text> : null}
          {entry.energy ? <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'energy')}: {translateOption(settings.language, ENERGY_LEVELS[entry.energy - 1] ?? "")}</Text> : null}
          {entry.sleep ? <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'sleep')}: {translateOption(settings.language, entry.sleep)}</Text> : null}
          {entry.movement?.length ? <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'movement')}: {entry.movement.map((v) => translateOption(settings.language, v)).join(", ")}</Text> : null}
          {entry.nourishment?.length ? <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'nourishment')}: {entry.nourishment.map((v) => translateOption(settings.language, v)).join(", ")}</Text> : null}
          {entry.symptoms?.length ? <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'symptoms')}: {entry.symptoms.map((v) => translateOption(settings.language, v)).join(", ")}</Text> : null}
          {entry.notes ? <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'notes')}: {entry.notes}</Text> : null}
          <TouchableOpacity testID={`edit-log-${date}`} accessibilityRole="button" style={[styles.deleteButton,{backgroundColor:PHASE_THEME[currentPhase].pill}]} onPress={()=>{setConfirmingDate(null);setEditingDate(date);}}><Text style={[styles.deleteButtonText,{color:PHASE_THEME[currentPhase].ink}]}>{translate(settings.language,"update_log")}</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.deleteButton,{backgroundColor:PHASE_THEME[currentPhase].pill}]} onPress={() => {setDeleteError("");setConfirmingDate(date);}}><Text style={[styles.deleteButtonText,{color:PHASE_THEME[currentPhase].ink}]}>{translate(settings.language, 'delete')}</Text></TouchableOpacity>
          {confirmingDate === date ? (
            <View style={styles.deleteConfirm}>
              <Text style={[styles.body, rtl && styles.rtlText]}>{translate(settings.language, 'delete_log_message')}</Text>
              {deleteError?<Text accessibilityRole="alert" style={styles.body}>{deleteError}</Text>:null}
              <View style={styles.deleteConfirmRow}>
                <TouchableOpacity style={[styles.deleteCancelButton,{backgroundColor:PHASE_THEME[currentPhase].soft}]} onPress={() => setConfirmingDate(null)}><Text style={styles.deleteCancelText}>{translate(settings.language, 'cancel')}</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.deleteButton,{backgroundColor:PHASE_THEME[currentPhase].pill},{ marginTop: 0 }]} testID={`confirm-delete-${date}`} disabled={deleting} onPress={async()=>{setDeleting(true);setDeleteError("");try{await deleteLog(date);setConfirmingDate(null);}catch{setDeleteError(onboardingText(settings.language,"genericError"));}finally{setDeleting(false);}}}><Text style={[styles.deleteButtonText,{color:PHASE_THEME[currentPhase].ink}]}>{translate(settings.language, 'delete')}</Text></TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
      ))}
      <LogModal visible={editingDate!==null} phaseColor={PHASE_THEME[editPhase].ink} phase={editPhase} language={settings.language} onClose={()=>setEditingDate(null)} onSave={handleSave} initialLog={editingDate?getLog(editingDate):undefined} title={editingDate && editingDate!==today?formatLogDate(editingDate,settings.language):undefined} saveLabel={editingDate && editingDate!==today?completionLabel(settings.language,"save"):undefined} />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  eyebrow: { color: BASE_THEME.muted, letterSpacing: 3, fontSize: 10, fontFamily: FONT_BOLD },
  heading: { color: BASE_THEME.dark, fontSize: 34, fontFamily: FONT_HEADING, fontWeight: "300", marginTop: 5, marginBottom: 18 },
  card: { ...GLASS_SURFACE,  shadowColor: BASE_THEME.accent, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 2, borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 20, padding: 18, marginBottom: 16 },
  addButton: { backgroundColor: BASE_THEME.ink, borderRadius: 50, padding: 15, alignItems: "center", marginBottom: 16, shadowColor: BASE_THEME.accent, shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  addButtonText: { color: "#fff", fontFamily: FONT_BOLD, fontSize: 13 },
  deleteButton: { marginTop: 10, alignSelf: "flex-end", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: BASE_THEME.pill },
  deleteButtonText: { color: BASE_THEME.ink, fontFamily: FONT_MEDIUM, fontSize: 12 },
  deleteConfirm: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: BASE_THEME.pill },
  deleteConfirmRow: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 8, marginTop: 10 },
  deleteCancelButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: BASE_THEME.soft },
  deleteCancelText: { color: BASE_THEME.dark, fontFamily: FONT_MEDIUM, fontSize: 12 },
  date: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 14, marginBottom: 8 },
  body: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21, marginTop: 3 },
});
