
import LoadingState from "@/components/LoadingState";
import { BASE_THEME, GLASS_SURFACE, PHASE_THEME } from "@/lib/phaseTheme";
import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  TextInput,
  Modal,
  Pressable,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ExpoHaptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { Image, PanResponder } from "react-native";
import MoodFace from "@/components/MoodFace";
import { Redirect, useRouter } from "expo-router";
import { useCycle, Phase, type DailyLog } from "@/context/CycleContext";
import TipLibrary from "@/components/TipLibrary";
import { preferredDailyTip } from "@/lib/tipSelection";
import { publishedArticles } from "@/data/articles";
import { phaseRange, phaseArc, phaseForCycleDay } from "@/lib/cycleCalendar";
import { completionLabel } from "@/lib/mooniiCompletionLabels";
import { onboardingText } from "@/lib/onboardingI18n";
import BrandLockup from "@/components/BrandLockup";
import { COUNTRIES, LANGUAGES, translate, translateOption, isRTL } from "@/lib/i18n";
import { translateCountry } from "@/data/localizedCountries";
import Svg, { Circle } from "react-native-svg";
import { useIsDesktop, desktopContentStyle } from "@/lib/layout";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM, FONT_BRAND, labelTracking } from "@/lib/fonts";

// ─── Haptics: safe for web and native ────────────────────────────────────────

const Haptics = {
  ImpactFeedbackStyle: ExpoHaptics.ImpactFeedbackStyle,
  NotificationFeedbackType: ExpoHaptics.NotificationFeedbackType,

  impactAsync: (style: ExpoHaptics.ImpactFeedbackStyle) =>
    Platform.OS === "web"
      ? Promise.resolve()
      : ExpoHaptics.impactAsync(style).catch(() => {}),

  notificationAsync: (type: ExpoHaptics.NotificationFeedbackType) =>
    Platform.OS === "web"
      ? Promise.resolve()
      : ExpoHaptics.notificationAsync(type).catch(() => {}),

  selectionAsync: () =>
    Platform.OS === "web"
      ? Promise.resolve()
      : ExpoHaptics.selectionAsync().catch(() => {}),
};

// ─── Data ─────────────────────────────────────────────────────────────────────



// ─── Cycle wheel ring (SVG) ──────────────────────────────────────────────────
// The wheel is one real SVG ring: a pale track circle plus one quarter-arc
// circle per phase. The old quadrant-clip technique (four bordered circles
// clipped by overflow:hidden quadrants) rendered broken on web — the arcs
// followed a larger, offset circle, never met at the joins, and the marker
// floated off the ring — so it is gone. Ring centreline radius = 84
// (track outer radius 92 minus half the 16px stroke). An SVG circle path
// starts at 3 o'clock and runs clockwise, so each arc's strokeDashoffset
// rotates its quarter to the right quadrant: ovulatory bottom-right (0°),
// luteal bottom-left (90°), menstrual top-left (180°), follicular
// top-right (270°). Butt caps make the arcs meet exactly at the joins.
const WHEEL_R = 90;
const WHEEL_SIZE = 260;
const WHEEL_CENTER = 130;
const WHEEL_C = 2 * Math.PI * WHEEL_R;
// Energy label per phase, using the existing energy strings: rest (low),
// rising (medium), peak (high), wind-down (medium). Design spec §4.
const PHASE_ENERGY: Record<Phase, string> = { menstrual: "energy_low", follicular: "energy_medium", ovulatory: "energy_high", luteal: "energy_medium" };

const MOODS = [
  { id: "energised", label: "Energised", icon: "activity" as const },
  { id: "happy", label: "Happy", icon: "sun" as const },
  { id: "calm", label: "Calm", icon: "wind" as const },
  { id: "tired", label: "Tired", icon: "moon" as const },
  { id: "anxious", label: "Anxious", icon: "alert-circle" as const },
  { id: "irritable", label: "Irritable", icon: "zap" as const },
  { id: "confident", label: "Confident", icon: "star" as const },
  { id: "withdrawn", label: "Withdrawn", icon: "cloud" as const },
];

export const ENERGY_LEVELS = ["Very low", "Low", "Medium", "High", "Very high"];
const SLEEP_OPTIONS = ["Poor", "Broken", "OK", "Good", "Great"];

const MOVEMENT_OPTIONS = [
  "Yoga",
  "Walk",
  "Run",
  "Gym",
  "Swim",
  "Dance",
  "Pilates",
  "Rest day",
];

const NOURISHMENT_OPTIONS = [
  "Wholesome",
  "Plant-based",
  "Light",
  "Comforting",
  "Skipped meals",
  "Cravings",
];

const SYMPTOM_OPTIONS = [
  "Cramps",
  "Bloating",
  "Headache",
  "Tender",
  "Brain fog",
  "Breakouts",
  "None",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

// ─── Animated card ────────────────────────────────────────────────────────────

function AnimatedCard({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 460,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

// ─── Hoverable row/button ───────────────────────────────────────────────────
// Web hover feedback (Pressable onHoverIn/onHoverOut) with the same tap
// behaviour on touch. Deliberately subtle — a blush tint plus a 1% grow —
// so the app feels alive without leaving Mandeep's calm palette.
function Hoverable({
  children,
  style,
  onPress,
  accessibilityRole,
  accessibilityLabel,
  testID,
}: {
  children: React.ReactNode;
  style?: any;
  onPress?: () => void;
  accessibilityRole?: "button";
  accessibilityLabel?: string;
  testID?: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={({ pressed }) => [
        style,
        hovered && { backgroundColor: BASE_THEME.pill, transform: [{ scale: 1.01 }] },
        pressed && { opacity: 0.85 },
      ]}
    >
      {children}
    </Pressable>
  );
}

// ─── Mood chip ────────────────────────────────────────────────────────────────

function MoodChip({
  mood,
  selected,
  phaseColor,
  phase,
  language,
  onPress,
}: {
  mood: (typeof MOODS)[0];
  language: string;
  selected: boolean;
  phaseColor: string;
  phase: Phase;
  onPress: () => void;
}) {
  const t = PHASE_THEME[phase];
  return (
    <TouchableOpacity
      onPress={() => {
        onPress();
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      style={[
        styles.moodChip,
        { backgroundColor: t.bg, borderColor: t.pill },
        selected && {
          backgroundColor: t.pill,
          borderColor: phaseColor,
          borderWidth: 1.5,
        },
      ]}
      activeOpacity={0.75}
    >
      <MoodFace mood={mood.id} size={22} color={selected ? phaseColor : BASE_THEME.muted} />
      <Text
        style={[
          styles.moodChipText,
          { color: selected ? BASE_THEME.dark : BASE_THEME.muted },
        ]}
      >
        {translateOption(language, mood.label)}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Generic chip row ─────────────────────────────────────────────────────────

function ChipRow({
  options,
  selected,
  phaseColor,
  phase,
  language,
  onPress,
}: {
  options: string[];
  language: string;
  selected: string[];
  phaseColor: string;
  phase: Phase;
  onPress: (v: string) => void;
  single?: boolean;
}) {
  const t = PHASE_THEME[phase];
  return (
    <View style={styles.chipsWrap}>
      {options.map((opt) => {
        const isSelected = selected.includes(opt);

        return (
          <TouchableOpacity
            key={opt}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            style={[
              styles.chip,
              { backgroundColor: t.bg, borderColor: t.pill },
              isSelected && {
                backgroundColor: t.pill,
                borderColor: phaseColor,
                borderWidth: 1.5,
              },
            ]}
            onPress={() => {
              onPress(opt);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.chipText,
                isSelected && {
                  color: BASE_THEME.dark,
                  fontFamily: FONT_MEDIUM,
                },
              ]}
            >
              {translateOption(language, opt)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function DraggableSlider({
  options,
  selected,
  phaseColor,
  phase,
  language,
  onChange,
  rtl,
}: {
  options: string[];
  selected: string;
  phaseColor: string;
  phase: Phase;
  language: string;
  onChange: (value: string) => void;
  rtl: boolean;
}) {
  const t = PHASE_THEME[phase];
  const trackRef = React.useRef<View>(null);
  const [trackWidth, setTrackWidth] = React.useState(0);

  const indexFromX = (x: number) => {
    if (trackWidth <= 0) return 0;
    const clamped = Math.max(0, Math.min(trackWidth, rtl ? trackWidth - x : x));
    const step = trackWidth / (options.length - 1);
    return Math.round(clamped / step);
  };

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const idx = indexFromX(e.nativeEvent.locationX);
        onChange(options[idx]);
        Haptics.selectionAsync();
      },
      onPanResponderMove: (e) => {
        const idx = indexFromX(e.nativeEvent.locationX);
        onChange(options[idx]);
      },
      onPanResponderRelease: () => {},
    })
  ).current;

  // D8: an untouched slider shows no value (no thumb, no fill) instead of
  // looking preset to the lowest option.
  const isSet = options.includes(selected);
  const activeIndex = Math.max(0, options.indexOf(selected));
  const ratio = options.length > 1 ? activeIndex / (options.length - 1) : 0;
  const thumbLeft = rtl ? (1 - ratio) * trackWidth : ratio * trackWidth;

  return (
    <View style={styles.sliderWrap}>
      <View
        ref={trackRef}
        style={[styles.sliderTrack, { backgroundColor: t.soft }]}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        {isSet ? <View style={[styles.sliderFill, { width: `${ratio * 100}%`, backgroundColor: t.accent, ...(rtl ? { left: undefined, right: 0 } : null) }]} /> : null}
        {isSet ? <View style={[styles.sliderThumb, { left: Math.max(0, thumbLeft - 10), backgroundColor: phaseColor }]} /> : null}
      </View>
      <View style={[styles.sliderPoints, rtl && { flexDirection: "row-reverse" }]}>
        {options.map((option) => {
          const active = selected === option;
          return (
            <TouchableOpacity
              key={option}
              accessibilityRole="button"
              accessibilityLabel={translateOption(language, option)}
              accessibilityState={{ selected: active }}
              onPress={() => { onChange(option); Haptics.selectionAsync(); }}
              style={styles.sliderPoint}
              activeOpacity={0.75}
            >
              <Text numberOfLines={2} style={[styles.sliderLabel, active && { color: phaseColor, fontFamily: FONT_BOLD }]}>
                {translateOption(language, option)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Log Modal ────────────────────────────────────────────────────────────────

export function LogModal({
  visible,
  phaseColor,
  phase,
  language,
  onClose,
  onSave,
  initialLog,
  title,
  saveLabel,
}: {
  visible: boolean;
  phaseColor: string;
  phase: Phase;
  language: string;
  onClose: () => void;
  onSave: (data: DailyLog) => void | Promise<void>;
  initialLog?: DailyLog;
  title?: string;
  saveLabel?: string;
}) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  const [moods, setMoods] = useState<string[]>([]);
  const [energy, setEnergy] = useState("");
  const [sleep, setSleep] = useState("");
  const [movement, setMovement] = useState<string[]>([]);
  const [nourishment, setNourishment] = useState<string[]>([]);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [saving,setSaving]=useState(false);
  const [saveError,setSaveError]=useState("");

  useEffect(() => {
    if (visible) {
      setSaveError("");
      setMoods(initialLog?.moods ?? []);
      setEnergy(initialLog?.energy ? ENERGY_LEVELS[initialLog.energy - 1] ?? "" : "");
      setSleep(initialLog?.sleep ?? "");
      setMovement(initialLog?.movement ?? []);
      setNourishment(initialLog?.nourishment ?? []);
      setSymptoms(initialLog?.symptoms ?? []);
      setNote(initialLog?.notes ?? "");

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 1,
          useNativeDriver: true,
          damping: 22,
          mass: 0.85,
          stiffness: 260,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, initialLog]);

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [700, 0],
  });

  const toggle = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const handleSave = async () => {
    if(saving) return;
    setSaving(true);setSaveError("");
    try {
      await onSave({moods,energy:energy?ENERGY_LEVELS.indexOf(energy)+1:undefined,sleep:sleep||undefined,movement,nourishment,symptoms,notes:note.trim()});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch(error) { setSaveError(error instanceof Error && error.message==="MOONII_LOG_SYNC_FAILED"?completionLabel(language,"syncFailed"):onboardingText(language,"genericError")); }
    finally {setSaving(false);}
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          { transform: [{ translateY }], paddingBottom: insets.bottom + 24 },
          null,
        ]}
      >
        <View style={[styles.handle, { backgroundColor: PHASE_THEME[phase].pill }]} />

        <View style={styles.sheetHeader}>
          <Text style={[styles.sheetTitle, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{title ?? translate(language, "today_log")}</Text>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={translate(language, "cancel")}
            style={[styles.closeBtn, { backgroundColor: PHASE_THEME[phase].soft }]}
            activeOpacity={0.7}
          >
            <Feather name="x" size={18} color={PHASE_THEME[phase].ink} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "feeling")}</Text>

          <View style={styles.moodGrid}>
            {MOODS.map((m) => (
              <MoodChip
                key={m.id}
                mood={m}
                language={language}
                selected={moods.includes(m.id)}
                phaseColor={phaseColor}
                phase={phase}
                onPress={() => setMoods((prev) => toggle(prev, m.id))}
              />
            ))}
          </View>

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "energy")}</Text>

          <DraggableSlider
            options={ENERGY_LEVELS}
            selected={energy}
            phaseColor={phaseColor}
            phase={phase}
            language={language}
            rtl={isRTL(language)}
            onChange={(value) => setEnergy(value)}
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "sleep")}</Text>

          <DraggableSlider
            options={SLEEP_OPTIONS}
            selected={sleep}
            phaseColor={phaseColor}
            phase={phase}
            language={language}
            rtl={isRTL(language)}
            onChange={(value) => setSleep(value)}
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "movement")}</Text>

          <ChipRow
            options={MOVEMENT_OPTIONS}
            language={language}
            selected={movement}
            phaseColor={phaseColor}
            phase={phase}
            onPress={(v) => setMovement((prev) => toggle(prev, v))}
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "nourishment")}</Text>

          <ChipRow
            options={NOURISHMENT_OPTIONS}
            language={language}
            selected={nourishment}
            phaseColor={phaseColor}
            phase={phase}
            onPress={(v) => setNourishment((prev) => toggle(prev, v))}
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "symptoms")}</Text>

          <ChipRow
            options={SYMPTOM_OPTIONS}
            language={language}
            selected={symptoms}
            phaseColor={phaseColor}
            phase={phase}
            onPress={(v) =>
              setSymptoms((prev) =>
                v === "None"
                  ? prev.includes("None")
                    ? []
                    : ["None"]
                  : toggle(
                      prev.filter((x) => x !== "None"),
                      v,
                    ),
              )
            }
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "anything")}</Text>

          <View style={[styles.noteWrap, { backgroundColor: PHASE_THEME[phase].bg, borderColor: PHASE_THEME[phase].pill }]}>
            <TextInput
              testID="daily-log-note"
              style={[styles.noteInput, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}
              value={note}
              onChangeText={setNote}
              placeholder={translate(language, "note_placeholder")}
              placeholderTextColor={BASE_THEME.muted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {saveError?<Text accessibilityRole="alert" style={{color:BASE_THEME.ink,fontFamily:FONT_BODY,marginBottom:10}}>{saveError}</Text>:null}
          <TouchableOpacity
            testID="daily-log-save"
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: phaseColor,opacity:saving?0.5:1 }]}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Text style={[styles.saveBtnText, isRTL(language) ? { textAlign: "center", writingDirection: "rtl" } : null]}>{saveLabel ?? translate(language, "save_log")}</Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isDesktop = useIsDesktop();

  const {
    ready,
    hasOnboarded,
    currentPhase,
    cycleDay,
    settings,
    currentUserId,
    saveLog,
    getLog,
    updateSettings,
  } = useCycle();

  const [modalVisible, setModalVisible] = useState(false);
  const [localeVisible, setLocaleVisible] = useState(false);
  const [remindersVisible,setRemindersVisible]=useState(false);
  // F5: record that a period started (today or up to 7 days back).
  const [periodVisible,setPeriodVisible]=useState(false);
  const [periodOffset,setPeriodOffset]=useState(0);
  const [periodSaving,setPeriodSaving]=useState(false);
  const [periodError,setPeriodError]=useState("");

  // Wheel interactivity: hovering the wheel grows it slightly; hovering or
  // tapping a phase tab previews that phase (its arc thickens, the others
  // dim, the centre shows its name and day range). Tap toggles the preview.
  const [selectedPhase, setSelectedPhase] = useState<Phase | null>(null);
  const [hoverPhase, setHoverPhase] = useState<Phase | null>(null);
  const previewPhase = hoverPhase ?? selectedPhase;
  const [selectedDay,setSelectedDay]=useState<number|null>(null);
  const wheelRef=useRef<View>(null);
  const wheelScale = useRef(new Animated.Value(1)).current;
  const animateWheel = useCallback((to: number) => {
    Animated.timing(wheelScale, {
      toValue: to,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [wheelScale]);

  // Все Hooks вызываются до условных return
  const nowLocal = new Date();
  const today = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;

  const handleSave = useCallback(
    (data: DailyLog) => {
      return saveLog(today, data);
    },
    [saveLog, today],
  );

  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) {
    // Signed-out visitors meet the public onboarding site first; its CTAs
    // lead into the existing /onboarding flow. A signed-in user who has
    // not onboarded yet keeps today's exact behaviour (straight to the
    // questionnaire), and onboarded users never reach this branch.
    return <Redirect href={currentUserId ? "/onboarding" : "/discover"} />;
  }

  const existingLog = getLog(today);
  const isLogged = !!(
    existingLog?.moods?.length ||
    existingLog?.energy ||
    existingLog?.sleep ||
    existingLog?.movement?.length ||
    existingLog?.nourishment?.length ||
    existingLog?.symptoms?.length ||
    existingLog?.notes?.trim()
  );

  const phaseColor = PHASE_THEME[currentPhase].ink;
  // Phase shown on the wheel: the previewed one while hovering/tapping a
  // phase tab, otherwise the current phase.
  const shownPhase = previewPhase ?? currentPhase;
  const previewRange = previewPhase
    ? phaseRange(previewPhase, settings.cycleLength, settings.periodLength)
    : null;

  // Phase and region define the available suggestions. Once the user checks in,
  // today's gift is re-ranked using their own energy, mood, sleep and symptoms.
  // The cycle phase organises the library; it does not predict how someone feels.
  const theme=PHASE_THEME[shownPhase];
  const rtl=isRTL(settings.language);
  const dailyTip = preferredDailyTip(shownPhase, settings.region, existingLog);

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? translate(settings.language, "greeting_morning") : h < 17 ? translate(settings.language, "greeting_afternoon") : translate(settings.language, "greeting_evening");
  })();

  const topPad = insets.top + 24;
  const shownDay=hoverPhase ? previewRange?.[0] ?? cycleDay : Math.min(settings.cycleLength,selectedDay ?? previewRange?.[0] ?? cycleDay);
  const handleWheelPress=(event:import("react-native").GestureResponderEvent)=>{
    let x=event.nativeEvent.locationX,y=event.nativeEvent.locationY;
    if(Platform.OS==="web"){
      const evt=event.nativeEvent as unknown as {clientX?:number;clientY?:number};
      const rect=(wheelRef.current as unknown as {getBoundingClientRect?:()=>{left:number;top:number}})?.getBoundingClientRect?.();
      if(rect&&evt.clientX!=null&&evt.clientY!=null){x=evt.clientX-rect.left;y=evt.clientY-rect.top;}
    }
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const dx=x-WHEEL_CENTER,dy=y-WHEEL_CENTER,r=Math.hypot(dx,dy);
    if(r<65){router.push("/cycle");return;}
    if(r>133)return;
    const day=Math.round(((Math.atan2(dy,dx)*180/Math.PI+450)%360)/360*settings.cycleLength)%settings.cycleLength+1;
    setSelectedDay(day);setSelectedPhase(phaseForCycleDay(day,settings.cycleLength,settings.periodLength));
  };

  return (
    <View style={[styles.container, {backgroundColor:theme.bg}]}>
      <View pointerEvents="none" style={[styles.ambient,{backgroundColor:theme.soft,...(Platform.OS==="web"?{filter:"blur(100px)"}:{})} as any]} />
      <View pointerEvents="none" style={[styles.ambientSecondary,{backgroundColor:theme.accent,...(Platform.OS==="web"?{filter:"blur(90px)"}:{})} as any]} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          {
            paddingHorizontal: 20,
            paddingTop: topPad,
            paddingBottom: 120,
          },
          desktopContentStyle(isDesktop),
        ]}
        showsVerticalScrollIndicator={false}
      >
        <AnimatedCard delay={0}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <BrandLockup />
            <View style={{flexDirection:"row",alignItems:"center",gap:6}}><TouchableOpacity testID="home-reminders" accessibilityRole="button" accessibilityLabel={completionLabel(settings.language,"reminders")} onPress={()=>setRemindersVisible(true)} style={[styles.headerCircle,{backgroundColor:theme.card}]}><Feather name="bell" size={17} color={theme.ink}/>{settings.notificationsEnabled&&!isLogged?<View style={[styles.reminderDot,{backgroundColor:theme.ink}]}/>:null}</TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel={translate(settings.language,"nav_profile")} onPress={()=>router.push("/profile")} style={[styles.headerCircle,{backgroundColor:theme.soft}]}><Feather name="user" size={17} color={theme.ink}/></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={translate(settings.language,"choose_language")} onPress={() => setLocaleVisible(true)} style={[styles.localeButton,{backgroundColor:theme.card}]}>
              <Feather name="globe" size={13} color={BASE_THEME.muted} />
              <Text style={[styles.localeButtonText,{color:theme.ink}]}>{(settings.language || "en").toUpperCase()}</Text>
            </TouchableOpacity></View>
          </View>
          <View style={[styles.greetingRow,rtl&&{flexDirection:"row-reverse"}]}><Text style={[styles.greeting,{color:theme.ink}]}>{greeting}{settings.name ? `, ${settings.name.split(" ")[0]}` : ""}</Text><Text style={[styles.greetingDate,{color:theme.ink}]}>{nowLocal.toLocaleDateString(settings.language,{weekday:"short",day:"numeric",month:"long"})}</Text></View>
        </AnimatedCard>

        <View style={{ flexDirection: isDesktop ? "row" : "column", gap: isDesktop ? 24 : 0, alignItems: "flex-start" }}>
        <View style={{ flex: isDesktop ? 1.05 : undefined, width: "100%" }}>
        <AnimatedCard delay={80}>
          <View style={[styles.cycleCard,{backgroundColor:theme.card,shadowColor:theme.accent}]}>
            <View style={[styles.calendarHeader,rtl&&{flexDirection:"row-reverse"}]}><View style={{flex:1}}><Text style={[styles.calendarTitle,{color:theme.dark},rtl&&{textAlign:"right"}]}>{translate(settings.language,"your_cycle")}</Text><Text style={[styles.calendarSub,{color:theme.ink},rtl&&{textAlign:"right"}]}>{completionLabel(settings.language,"estimated")}</Text></View><Text style={[styles.calendarMonth,{color:theme.ink}]}>{nowLocal.toLocaleDateString(settings.language,{month:"short",year:"numeric"})}</Text></View>
            <Pressable
              ref={wheelRef}
              testID="home-wheel"
              accessibilityRole="button"
              accessibilityLabel={translate(settings.language, "your_cycle")}
              onPress={handleWheelPress}
              onHoverIn={() => animateWheel(1.05)}
              onHoverOut={() => animateWheel(1)}
              style={({ pressed }) => [styles.homeWheelPress, pressed && { opacity: 0.94 }]}
            >
              <Animated.View style={[styles.homeWheel, { transform: [{ scale: wheelScale }] }]}>
                <Svg width={WHEEL_SIZE} height={WHEEL_SIZE} style={styles.homeWheelSvg}>
                  <Circle cx={WHEEL_CENTER} cy={WHEEL_CENTER} r={WHEEL_R} fill="none" stroke={theme.soft} strokeWidth={36} />
                  {(["menstrual", "follicular", "ovulatory", "luteal"] as Phase[]).filter(phase=>phaseRange(phase,settings.cycleLength,settings.periodLength)).map((phase) => (
                    <Circle
                      key={phase}
                      cx={WHEEL_CENTER}
                      cy={WHEEL_CENTER}
                      r={WHEEL_R}
                      fill="none"
                      stroke={PHASE_THEME[phase].accent}
                      strokeWidth={phase === shownPhase ? 36 : 32}
                      strokeLinecap="butt"
                      strokeDasharray={phaseArc(phase,settings.cycleLength,settings.periodLength,WHEEL_C).dasharray}
                      strokeDashoffset={phaseArc(phase,settings.cycleLength,settings.periodLength,WHEEL_C).dashoffset}
                      opacity={phase === shownPhase ? 1 : 0.35}
                    />
                  ))}
                  {Array.from({length:settings.cycleLength},(_,i)=>{
                    const d=i+1,angle=i/settings.cycleLength*Math.PI*2-Math.PI/2,active=d===shownDay;
                    const p=phaseForCycleDay(d,settings.cycleLength,settings.periodLength),color=PHASE_THEME[p].accent;
                    const x=WHEEL_CENTER+122*Math.cos(angle),y=WHEEL_CENTER+122*Math.sin(angle);
                    return <React.Fragment key={d}>{active?<Circle cx={x} cy={y} r={8} fill={color} opacity={0.2}/>:null}<Circle cx={x} cy={y} r={active?6:3.5} fill={d<=shownDay?color:"#e8dde2"} opacity={active?1:d<shownDay?0.65:0.4}/></React.Fragment>;
                  })}
                </Svg>
                <View pointerEvents="none" style={[styles.homeWheelCenter,{backgroundColor:theme.card}]}>
                  <Text style={[styles.homeWheelDay, { color: theme.ink }]}>{shownDay}</Text>
                  <Text style={styles.homeWheelDayLabel}>{translate(settings.language, "day_of_cycle")}</Text>
                  <Text style={[styles.homeWheelPhase, { color: theme.ink }]}>{translate(settings.language, shownPhase)}</Text>
                  <Text style={styles.homeWheelLength}>
                    {previewRange
                      ? `${previewRange[0]}–${previewRange[1]} ${translate(settings.language, "days_unit")}`
                      : `${settings.cycleLength} ${translate(settings.language, "cycle")}`}
                  </Text>
                </View>
              </Animated.View>
            </Pressable>
            <View style={styles.homePhaseTabs}>
              {(["menstrual", "follicular", "ovulatory", "luteal"] as Phase[]).map((phase) => (
                <Pressable
                  key={phase}
                  testID={`phase-tab-${phase}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: shownPhase === phase }}
                  disabled={!phaseRange(phase,settings.cycleLength,settings.periodLength)}
                  onHoverIn={() => {if(phaseRange(phase,settings.cycleLength,settings.periodLength))setHoverPhase(phase);}}
                  onHoverOut={() => setHoverPhase(null)}
                  onPress={() => {setSelectedDay(null);setSelectedPhase((p) => (p === phase ? null : phase));}}
                  style={[styles.homePhaseTab, shownPhase === phase && { backgroundColor: PHASE_THEME[phase].pill, borderColor: PHASE_THEME[phase].accent }]}
                >
                  <Text style={[styles.homePhaseText, shownPhase === phase && { color: PHASE_THEME[phase].ink }]} numberOfLines={1}>
                    {translate(settings.language, phase)}
                  </Text>
                  <Text style={[styles.phaseDays,{color:PHASE_THEME[phase].ink}]}>{(()=>{const range=phaseRange(phase,settings.cycleLength,settings.periodLength);return range?`${range[0].toLocaleString(settings.language)}–${range[1].toLocaleString(settings.language)}`:"–";})()}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[styles.homeWheelHint,{color:theme.ink}]}>{completionLabel(settings.language,"estimated")} · {translate(settings.language,"cycle_day_description",{day:cycleDay})}</Text>
          </View>
        </AnimatedCard>

        </View>
        <View style={{ flex: isDesktop ? 1 : undefined, width: "100%" }}>
        {isDesktop?(
        <AnimatedCard delay={220}>
          <Hoverable style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: theme.card, borderRadius: 18, padding: 14, marginBottom: 20 }} onPress={() => router.push("/report")} accessibilityRole="button" testID="reports-row">
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: theme.pill, alignItems: "center", justifyContent: "center" }}>
              <Feather name="bar-chart-2" size={17} color={theme.ink} />
            </View>
            <Text style={{ flex: 1, color: theme.dark, fontFamily: FONT_BOLD, fontSize: 13 }}>{translate(settings.language, "reports")}</Text>
            <Feather name="chevron-right" size={18} color={theme.ink} />
          </Hoverable>
        </AnimatedCard>
        ):null}

        <AnimatedCard delay={240}>
          {(()=>{
            // D4: "PHASE n · DAY x OF y" + energy chip + phase title + insight.
            const order:Phase[]=["menstrual","follicular","ovulatory","luteal"];
            const range=phaseRange(shownPhase,settings.cycleLength,settings.periodLength);
            const position=range?translate(settings.language,"phase_position",{n:order.indexOf(shownPhase)+1,x:Math.min(range[1],Math.max(range[0],shownDay))-range[0]+1,y:range[1]-range[0]+1}):"";
            const energyKey=PHASE_ENERGY[shownPhase];
            return <View testID="phase-card" style={[styles.snapshot,{backgroundColor:theme.card,shadowColor:theme.accent}]}>
              <View style={[styles.snapshotTop,rtl&&{flexDirection:"row-reverse"}]}>
                <Text testID="phase-position" style={[styles.snapshotEyebrow,{color:theme.ink},labelTracking(settings.language)]}>{position}</Text>
                <View style={[styles.energyChip,{backgroundColor:theme.pill,borderColor:theme.soft}]}><Text style={[styles.energyChipText,{color:theme.ink}]}>{translate(settings.language,energyKey)}</Text></View>
              </View>
              <Text style={[styles.snapshotTitle,{color:theme.dark},rtl&&{textAlign:"right"}]}>{translate(settings.language,`phase_desc_${shownPhase}`)}</Text>
              <View style={[styles.snapshotInsight,{backgroundColor:theme.pill,borderLeftColor:theme.ink}]}><Text style={[styles.snapshotLabel,{color:theme.ink}]}>{translate(settings.language,"today_insight")}</Text><Text style={[styles.snapshotText,{color:theme.dark}]}>{translate(settings.language,`insight_${shownPhase}`)}</Text></View>
            </View>;
          })()}
        </AnimatedCard>



        <AnimatedCard delay={280}>
          <TipLibrary phase={shownPhase} region={settings.region} language={settings.language} compact preferredTip={dailyTip} />
        </AnimatedCard>

        <AnimatedCard delay={320}>
          {/* D6: one card — heading + status, then either the summary or the check-in action. */}
          <View testID="daily-log-card" style={[styles.logCard,{backgroundColor:theme.card,shadowColor:theme.accent}]}>
            <View style={[styles.logHeader,rtl&&{flexDirection:"row-reverse"}]}>
              <Text style={[styles.logHeading,{color:theme.dark}]}>{translate(settings.language, "daily_log")}</Text>
              <Text testID="daily-log-status" style={[styles.logStatus,{color:theme.ink},labelTracking(settings.language)]}>{translate(settings.language, isLogged ? "logged_status" : "not_logged")}</Text>
            </View>
            {isLogged ? (
              <>
                <Text style={[styles.logSummaryLine,{color:theme.dark},rtl&&{textAlign:"right"}]}>
                  {existingLog?.moods?.length
                    ? existingLog.moods.slice(0, 3).map((moodId: string) => {
                        const mood = MOODS.find((item) => item.id === moodId);
                        return mood ? translateOption(settings.language, mood.label) : moodId;
                      }).join(", ")
                    : translate(settings.language, "log_saved")}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.logUpdateBtn, { borderColor: theme.ink }]}
                  onPress={() => {
                    setModalVisible(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="edit-2" size={12} color={theme.ink} style={{ marginRight: 6 }} />
                  <Text style={[styles.logUpdateText, { color: theme.ink }]}>{translate(settings.language, "update_log")}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity testID="daily-log-cta" accessibilityRole="button" accessibilityLabel={translate(settings.language,"log_today")} onPress={()=>{setModalVisible(true);Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);}} activeOpacity={0.85} style={[styles.logTriggerRow,rtl&&{flexDirection:"row-reverse"}]}>
                <View style={{flex:1}}>
                  <Text style={[styles.logTriggerTitle,{color:theme.dark},rtl&&{textAlign:"right"}]}>{translate(settings.language,"log_today")}</Text>
                  <Text style={[styles.logHint,{color:theme.ink},rtl&&{textAlign:"right"}]}>{translate(settings.language,"log_hint")}</Text>
                </View>
                <View style={[styles.logPlus,{backgroundColor:theme.ink}]}><Feather name="plus" size={22} color="#fff"/></View>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity testID="period-started" accessibilityRole="button" onPress={()=>setPeriodVisible(true)} style={[styles.periodButton,{borderColor:theme.soft,backgroundColor:theme.card},rtl&&{flexDirection:"row-reverse"}]}>
            <Feather name="droplet" size={15} color={PHASE_THEME.menstrual.ink}/>
            <Text style={[styles.periodButtonText,{color:theme.dark}]}>{translate(settings.language,"period_started")}</Text>
          </TouchableOpacity>
        </AnimatedCard>
        {!isDesktop?(
        <AnimatedCard delay={220}>
          <Hoverable style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: theme.card, borderRadius: 18, padding: 14, marginBottom: 20 }} onPress={() => router.push("/report")} accessibilityRole="button" testID="reports-row">
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: theme.pill, alignItems: "center", justifyContent: "center" }}>
              <Feather name="bar-chart-2" size={17} color={theme.ink} />
            </View>
            <Text style={{ flex: 1, color: theme.dark, fontFamily: FONT_BOLD, fontSize: 13 }}>{translate(settings.language, "reports")}</Text>
            <Feather name="chevron-right" size={18} color={theme.ink} />
          </Hoverable>
        </AnimatedCard>
        ):null}


        <AnimatedCard delay={280}>
          <Hoverable style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: theme.soft, borderRadius: 18, padding: 12 }} onPress={() => router.push("/community")}>
            <Image source={require("../assets/design-reference/community-three-women.png")} style={{ width: 60, height: 60 }} resizeMode="contain" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.dark, fontFamily: FONT_BOLD, fontSize: 14 }}>{translate(settings.language, "nav_community")}</Text>
              <Text style={{ color: theme.ink, fontFamily: FONT_BODY, fontSize: 12 }}>{translate(settings.language, publishedArticles().length ? "articles_intro" : "articles_coming_soon")}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={theme.ink} />
          </Hoverable>
        </AnimatedCard>


        </View>
        </View>
      </ScrollView>

      <Modal visible={periodVisible} transparent animationType="fade" onRequestClose={()=>setPeriodVisible(false)}>
        <View style={styles.localeBackdrop}>
          <View testID="period-sheet" style={[styles.localeSheet,{backgroundColor:theme.card}]}>
            <View style={styles.localeHeader}>
              <Text style={[styles.localeTitle,{color:theme.dark}]}>{translate(settings.language,"period_confirm_title")}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={translate(settings.language,"cancel")} onPress={()=>setPeriodVisible(false)}><Feather name="x" size={20} color={theme.ink}/></TouchableOpacity>
            </View>
            <Text style={[styles.snapshotText,{color:theme.dark,marginBottom:14},rtl&&{textAlign:"right"}]}>{translate(settings.language,"period_confirm_body")}</Text>
            <View style={styles.periodDays}>
              {Array.from({length:8},(_,n)=>n).map((n)=>{
                const label=n===0?translate(settings.language,"period_today"):n===1?translate(settings.language,"period_yesterday"):translate(settings.language,"period_days_ago",{n});
                const selected=periodOffset===n;
                return <Pressable key={n} testID={`period-offset-${n}`} accessibilityRole="radio" accessibilityState={{selected}} onPress={()=>setPeriodOffset(n)} style={[styles.periodDay,{borderColor:selected?PHASE_THEME.menstrual.ink:theme.soft,backgroundColor:selected?PHASE_THEME.menstrual.pill:"transparent"}]}><Text style={[styles.periodDayText,{color:selected?PHASE_THEME.menstrual.ink:theme.dark}]}>{label}</Text></Pressable>;
              })}
            </View>
            {periodError?<Text accessibilityRole="alert" style={{color:BASE_THEME.ink,fontFamily:FONT_BODY,marginTop:10}}>{periodError}</Text>:null}
            <TouchableOpacity testID="period-confirm" accessibilityRole="button" disabled={periodSaving} onPress={async()=>{
              setPeriodSaving(true);setPeriodError("");
              const d=new Date();d.setDate(d.getDate()-periodOffset);
              const iso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
              try{
                // Only the cycle anchor changes; daily logs are never touched.
                await updateSettings({lastPeriodStart:iso});
                setPeriodVisible(false);setPeriodOffset(0);setSelectedPhase(null);setSelectedDay(null);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }catch{
                // Saved on this device; the upload is queued and retried.
                setPeriodVisible(false);setPeriodOffset(0);setSelectedPhase(null);setSelectedDay(null);
              }finally{setPeriodSaving(false);}
            }} style={[styles.localeDone,{backgroundColor:PHASE_THEME.menstrual.ink,opacity:periodSaving?0.6:1}]}>
              <Text style={styles.localeDoneText}>{translate(settings.language,"period_confirm_button")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={remindersVisible} transparent animationType="fade" onRequestClose={()=>setRemindersVisible(false)}><View style={styles.localeBackdrop}><View style={[styles.localeSheet,{backgroundColor:theme.card}]}><View style={styles.localeHeader}><Text style={[styles.localeTitle,{color:theme.dark}]}>{completionLabel(settings.language,"reminders")}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel={translate(settings.language,"done")} onPress={()=>setRemindersVisible(false)}><Feather name="x" size={20} color={theme.ink}/></TouchableOpacity></View><Text style={[styles.snapshotText,{color:theme.dark,marginBottom:12},rtl&&{textAlign:"right"}]}>{completionLabel(settings.language,"reminderBody")}</Text>{settings.notificationsEnabled&&!isLogged?<TouchableOpacity testID="reminder-check-in" onPress={()=>{setRemindersVisible(false);setModalVisible(true);}} style={[styles.localeDone,{backgroundColor:theme.ink}]}><Text style={styles.localeDoneText}>{translate(settings.language,"log_today")}</Text></TouchableOpacity>:<Text style={[styles.snapshotText,{color:theme.ink}]}>{isLogged?translate(settings.language,"log_saved"):completionLabel(settings.language,"disabled")}</Text>}<TouchableOpacity accessibilityRole="button" onPress={()=>{setRemindersVisible(false);router.push("/profile");}} style={{paddingVertical:14,alignItems:"center"}}><Text style={[styles.snapshotText,{color:theme.ink}]}>{translate(settings.language,"preferences")}</Text></TouchableOpacity></View></View></Modal>
      <Modal visible={localeVisible} transparent animationType="fade" onRequestClose={() => setLocaleVisible(false)}>
        <View style={styles.localeBackdrop}>
          <View style={[styles.localeSheet, null]}>
            <View style={styles.localeHeader}>
              <Text style={[styles.localeTitle,{color:theme.dark}]}>{translate(settings.language, "language_country")}</Text>
              <TouchableOpacity onPress={() => setLocaleVisible(false)}><Feather name="x" size={20} color={BASE_THEME.muted} /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.localeSection,{color:theme.ink}]}>{translate(settings.language, "choose_language")}</Text>
              {LANGUAGES.map((item) => (
                <TouchableOpacity key={item.code} style={[styles.localeOption,{borderBottomColor:theme.pill}]} onPress={() => updateSettings({ language: item.code })}>
                  <Text style={[styles.localeOptionText,{color:theme.dark}]}>{item.label}</Text>
                  {settings.language === item.code ? <Feather name="check" size={17} color={theme.ink} /> : null}
                </TouchableOpacity>
              ))}
              <Text style={[styles.localeSection,{color:theme.ink}]}>{translate(settings.language, "choose_country")}</Text>
              {COUNTRIES.map((country) => (
                <TouchableOpacity key={country} style={[styles.localeOption,{borderBottomColor:theme.pill}]} onPress={() => updateSettings({ country, region: country })}>
                  <Text style={[styles.localeOptionText, isRTL(settings.language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translateCountry(settings.language, country)}</Text>
                  {settings.country === country ? <Feather name="check" size={17} color={theme.ink} /> : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.localeDone} onPress={() => setLocaleVisible(false)}><Text style={styles.localeDoneText}>{translate(settings.language, "done")}</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <LogModal
        visible={modalVisible}
        phaseColor={phaseColor}
        phase={currentPhase}
        language={settings.language}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
        initialLog={existingLog}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  headerCircle:{width:34,height:34,borderRadius:17,alignItems:"center",justifyContent:"center",position:"relative",marginBottom:7},
  reminderDot:{width:7,height:7,borderRadius:4,position:"absolute",right:4,top:4},
  localeButton: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 20, backgroundColor: "#fff", marginBottom: 7 },
  localeButtonText: { fontFamily: FONT_MEDIUM, fontSize: 9, color: BASE_THEME.muted, maxWidth: 125 },
  localeBackdrop: { flex: 1, backgroundColor: "rgba(26,16,21,0.35)", justifyContent: "center", padding: 18 },
  localeSheet: { maxHeight: "85%", backgroundColor: BASE_THEME.bg, borderRadius: 22, padding: 18 },
  localeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  localeTitle: { fontFamily: FONT_BOLD, fontSize: 17, color: BASE_THEME.dark },
  localeSection: { fontFamily: FONT_BOLD, fontSize: 10, letterSpacing: 1.4, color: BASE_THEME.muted, marginTop: 14, marginBottom: 5 },
  localeOption: { minHeight: 39, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BASE_THEME.pill, paddingVertical: 7 },
  localeOptionText: { fontFamily: FONT_BODY, fontSize: 13, color: BASE_THEME.dark },
  localeDone: { backgroundColor: BASE_THEME.ink, borderRadius: 14, padding: 12, alignItems: "center", marginTop: 12 },
  localeDoneText: { fontFamily: FONT_BOLD, color: "#fff", fontSize: 13 },
  ambient:{position:"absolute",width:460,height:460,borderRadius:230,top:-130,left:-100,opacity:0.4},
  ambientSecondary:{position:"absolute",width:300,height:300,borderRadius:150,bottom:-80,right:-80,opacity:0.18},
  greetingRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  greetingDate:{fontFamily: FONT_HEADING, fontWeight: "300",fontSize:13,marginBottom:14},
  calendarHeader:{width:"100%",flexDirection:"row",alignItems:"center",paddingHorizontal:6,marginBottom:6},
  calendarTitle:{fontFamily: FONT_HEADING, fontWeight: "300",fontSize:18},
  calendarSub:{fontFamily:FONT_BODY,fontSize:11,marginTop:2},
  calendarMonth:{fontFamily:FONT_MEDIUM,fontSize:10},
  snapshot:{backgroundColor:BASE_THEME.card,borderWidth:1,borderColor:BASE_THEME.border,borderRadius:22,padding:20,marginBottom:16,shadowColor:BASE_THEME.accent,shadowOpacity:0.25,shadowRadius:20,shadowOffset:{width:0,height:4},elevation:2},
  snapshotTitle:{fontFamily: FONT_HEADING, fontWeight: "300",fontSize:28,lineHeight:32,marginBottom:12},
  snapshotTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10,marginBottom:6},
  snapshotEyebrow:{fontFamily:FONT_BOLD,fontSize:10,letterSpacing:2,textTransform:"uppercase",flexShrink:1},
  energyChip:{borderRadius:50,borderWidth:1,paddingHorizontal:12,paddingVertical:5},
  energyChipText:{fontFamily:FONT_MEDIUM,fontSize:12},
  snapshotInsight:{borderRadius:14,borderLeftWidth:3,padding:13},
  snapshotLabel:{fontFamily:FONT_BOLD,fontSize:10,marginBottom:5},
  snapshotText:{fontFamily:FONT_BODY,fontSize:13,lineHeight:21},
  container: { flex: 1, backgroundColor: BASE_THEME.bg },
  scroll: { flex: 1 },

  wordmark: {
    fontFamily: FONT_BRAND,
    fontSize: 34,
    color: BASE_THEME.dark,
    letterSpacing: 2,
    lineHeight: 38,
    marginBottom: 4,
  },
  greeting: {
    fontFamily: FONT_BODY,
    fontSize: 13,
    color: BASE_THEME.muted,
    marginBottom: 14,
  },

  sectionLabel: {
    fontFamily: FONT_BOLD,
    fontSize: 9,
    letterSpacing: 2.5,
    color: BASE_THEME.muted,
    textTransform: "uppercase",
    marginBottom: 10,
    marginLeft: 2,
  },

  cycleCard: { ...GLASS_SURFACE,  borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card,
    borderRadius: 28,
    marginBottom: 18,
    paddingTop: 28,
    paddingHorizontal: 20,
    paddingBottom: 24,
    alignItems: "center",
    shadowColor: BASE_THEME.accent,
    shadowOpacity: 0.25,
    shadowRadius: 36,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  homeWheel: { width: WHEEL_SIZE, height: WHEEL_SIZE, alignItems: "center", justifyContent: "center" },
  homeWheelPress: { width: WHEEL_SIZE, height: WHEEL_SIZE },
  homeWheelSvg: { position: "absolute" },
  homeWheelMarker: { position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: BASE_THEME.dark, borderWidth: 2, borderColor: "#fff", zIndex: 3 },
  homeWheelCenter: { width: 140, height: 140, borderRadius: 70, backgroundColor: "transparent", alignItems: "center", justifyContent: "center" },
  homeWheelDay: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 38, lineHeight: 42 },
  homeWheelDayLabel: { fontFamily: FONT_BOLD, fontSize: 8, letterSpacing: 1.4, color: BASE_THEME.muted },
  homeWheelPhase: { fontFamily: FONT_BOLD, fontSize: 12, marginTop: 6 },
  homeWheelLength: { fontFamily: FONT_BODY, fontSize: 10, color: BASE_THEME.muted, marginTop: 2 },
  homePhaseTabs: { flexDirection: "row", width: "100%", gap: 5, marginTop: 12 },
  homePhaseTab: { flex: 1, minHeight: 42, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, borderRadius: 11, borderWidth: 1, borderColor: BASE_THEME.pill, backgroundColor: "#fff", paddingHorizontal: 2, paddingVertical: 5 },
  homePhaseDot: { width: 5, height: 5, borderRadius: 3 },
  homePhaseText: { color: BASE_THEME.muted, fontFamily: FONT_MEDIUM, fontSize: 9, textAlign: "center" },
  phaseDays:{fontFamily:FONT_BODY,fontSize:9,textAlign:"center"},
  homeWheelHint: { fontFamily: FONT_BODY, fontSize: 10, lineHeight: 15, color: BASE_THEME.muted, textAlign: "center", marginTop: 9 },
  cycleCardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 22,
    gap: 0,
  },
  dayBlock: { alignItems: "center", minWidth: 80 },
  dayNumber: {
    fontFamily: FONT_HEADING, fontWeight: "300",
    fontSize: 72,
    lineHeight: 78,
  },
  dayLabel: {
    fontFamily: FONT_BOLD,
    fontSize: 8,
    letterSpacing: 2,
    color: BASE_THEME.muted,
    textTransform: "uppercase",
    marginTop: -4,
  },
  divider: { width: 1, height: 90, marginHorizontal: 20 },
  phaseBlock: { flex: 1, gap: 4 },
  phaseName: { fontFamily: FONT_BOLD, fontSize: 18 },
  cycleLength: {
    fontFamily: FONT_BODY,
    fontSize: 11,
    color: BASE_THEME.muted,
  },
  phaseBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 50,
    marginTop: 4,
  },
  phaseBadgeText: {
    fontFamily: FONT_BOLD,
    fontSize: 9,
    letterSpacing: 1,
  },
  phaseDescription: {
    fontFamily: FONT_HEADING, fontWeight: "300",
    fontSize: 15,
    color: BASE_THEME.dark,
    marginTop: 2,
  },
  phaseEnergy: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    color: BASE_THEME.muted,
  },

  insightCard: { ...GLASS_SURFACE,  borderWidth: 1, borderColor: BASE_THEME.border, flexDirection: "row",
    backgroundColor: BASE_THEME.card,
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
    gap: 14,
    shadowColor: BASE_THEME.accent,
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  insightAccent: { width: 3, borderRadius: 2, flexShrink: 0 },
  insightText: {
    fontFamily: FONT_BODY,
    fontSize: 14,
    color: BASE_THEME.dark,
    lineHeight: 24,
    fontStyle: "italic",
    flex: 1,
  },

  planCard: { ...GLASS_SURFACE,  borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card,
    borderRadius: 20,
    padding: 6,
    marginBottom: 20,
    shadowColor: BASE_THEME.accent,
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  planIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  planLabel: {
    fontFamily: FONT_BOLD,
    fontSize: 8,
    letterSpacing: 2,
    marginBottom: 3,
  },
  planValue: {
    fontFamily: FONT_BODY,
    fontSize: 13,
    color: BASE_THEME.dark,
  },
  planDivider: {
    height: 1,
    backgroundColor: BASE_THEME.soft,
    marginHorizontal: 16,
  },

  logTrigger:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12,minHeight:58,padding:16,borderRadius:20,marginBottom:16,backgroundColor:BASE_THEME.card,borderWidth:1,borderColor:BASE_THEME.border,shadowColor:BASE_THEME.accent,shadowOpacity:0.25,shadowRadius:20,shadowOffset:{width:0,height:4},elevation:2},
  logTriggerTitle:{fontFamily: FONT_MEDIUM,fontSize:16,marginBottom:4},
  logPlus:{width:44,height:44,borderRadius:22,alignItems:"center",justifyContent:"center"},
  logHeader:{flexDirection:"row",alignItems:"baseline",justifyContent:"space-between",gap:10,marginBottom:12},
  logHeading:{fontFamily:FONT_HEADING,fontWeight:"300",fontSize:28,lineHeight:32},
  logTriggerRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12,minHeight:48},
  periodButton:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8,borderWidth:1,borderRadius:50,paddingVertical:12,paddingHorizontal:18,marginBottom:20,minHeight:44},
  periodButtonText:{fontFamily:FONT_MEDIUM,fontSize:14},
  periodDays:{flexDirection:"row",flexWrap:"wrap",gap:8,marginBottom:6},
  periodDay:{borderWidth:1,borderRadius:50,paddingVertical:9,paddingHorizontal:14,minHeight:40,justifyContent:"center"},
  periodDayText:{fontFamily:FONT_MEDIUM,fontSize:13},
  logCard: { ...GLASS_SURFACE,  borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card,
    borderRadius: 22,
    padding: 22,
    marginBottom: 20,
    shadowColor: BASE_THEME.accent,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  logStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  logStatusDot: { width: 7, height: 7, borderRadius: 4 },
  logStatus: {
    fontFamily: FONT_BOLD,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  logStatusEmpty: {
    fontFamily: FONT_BOLD,
    fontSize: 10,
    letterSpacing: 1.5,
    color: BASE_THEME.muted,
    flex: 1,
  },
  checkInBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 50,
  },
  checkInText: {
    fontFamily: FONT_BOLD,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  logBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 50,
    marginBottom: 10,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  logBtnText: {
    fontFamily: FONT_BOLD,
    fontSize: 15,
    color: "#fff",
  },
  logHint: {
    fontFamily: FONT_BODY,
    fontSize: 11,
    color: BASE_THEME.muted,
    textAlign: "center",
  },
  logSummaryLine: {
    fontFamily: FONT_BODY,
    fontSize: 14,
    color: BASE_THEME.dark,
    marginBottom: 14,
    textTransform: "capitalize",
  },
  logUpdateBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 50,
    borderWidth: 1.5,
  },
  logUpdateText: {
    fontFamily: FONT_MEDIUM,
    fontSize: 12,
  },

  fabWrap: { position: "absolute", right: 20 },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },

  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(26,16,21,0.5)",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: "92%",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -8 },
    elevation: 20,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: BASE_THEME.pill,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 14,
    marginBottom: 0,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  sheetTitle: {
    fontFamily: FONT_BOLD,
    fontSize: 18,
    color: BASE_THEME.dark,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BASE_THEME.soft,
    alignItems: "center",
    justifyContent: "center",
  },

  sheetSection: {
    fontFamily: FONT_BOLD,
    fontSize: 9,
    letterSpacing: 2.5,
    // Section eyebrows are small caps labels; pillar names themselves are
    // stored in Title Case (D1) and only uppercased in this eyebrow style.
    textTransform: "uppercase",
    color: BASE_THEME.muted,
    marginLeft: 24,
    marginBottom: 10,
    marginTop: 18,
  },
  moodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 24,
    marginBottom: 4,
  },
  moodChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 50,
    backgroundColor: BASE_THEME.bg,
    borderWidth: 1,
    borderColor: BASE_THEME.pill,
  },
  moodChipText: {
    fontFamily: FONT_BODY,
    fontSize: 12,
  },
  sliderWrap: { height: 58, justifyContent: "flex-start", marginBottom: 8, position: "relative" },
  // The track spans exactly between the first and last label centres (10%
  // insets), so the thumb sits above the active label at every step.
  sliderTrack: { position: "absolute", left: "10%", right: "10%", top: 7, height: 4, backgroundColor: BASE_THEME.soft, borderRadius: 2 },
  sliderFill: { height: 4, borderRadius: 2, position: "absolute", left: 0, top: 0 },
  sliderThumb: { position: "absolute", top: -8, width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: "#fff", elevation: 2 },
  // Labels sit below the track: the track is absolutely positioned, so
  // without this margin the labels rendered at the same height as the
  // track and the thumb covered the first label ("Very low" read as
  // "ery low", "Poor" lost its P).
  sliderPoints: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginTop: 24 },
  sliderPoint: { flex: 1, alignItems: "center", gap: 5, minWidth: 0 },
  sliderLabel: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 10, textAlign: "center", lineHeight: 13 },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 24,
    marginBottom: 4,
  },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 50,
    backgroundColor: BASE_THEME.bg,
    borderWidth: 1,
    borderColor: BASE_THEME.pill,
  },
  chipText: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    color: BASE_THEME.muted,
  },
  noteWrap: {
    marginHorizontal: 24,
    backgroundColor: BASE_THEME.bg,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: BASE_THEME.pill,
    marginBottom: 4,
  },
  noteInput: {
    fontFamily: FONT_BODY,
    fontSize: 14,
    color: BASE_THEME.dark,
    minHeight: 80,
    lineHeight: 22,
    paddingTop: 0,
  },
  saveBtn: {
    marginHorizontal: 24,
    marginTop: 22,
    marginBottom: 8,
    paddingVertical: 17,
    borderRadius: 50,
    alignItems: "center",
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  saveBtnText: {
    fontFamily: FONT_BOLD,
    fontSize: 15,
    color: "#fff",
  },
});
