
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
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ExpoHaptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { Image, PanResponder } from "react-native";
import MoodFace from "@/components/MoodFace";
import { Redirect, useRouter } from "expo-router";
import { useCycle, Phase, type DailyLog } from "@/context/CycleContext";
import TipLibrary, { TipCard } from "@/components/TipLibrary";
import { getTipsForPhase } from "@/data/tipLibrary";
import BrandLockup from "@/components/BrandLockup";
import { COUNTRIES, LANGUAGES, translate, translateOption, isRTL } from "@/lib/i18n";
import { translateCountry } from "@/data/localizedCountries";
import Svg, { Circle } from "react-native-svg";
import { useIsDesktop, desktopContentStyle, DESKTOP_MAX_WIDTH } from "@/lib/layout";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM, labelTracking } from "@/lib/fonts";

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

const PHASE_COLORS: Record<Phase, string> = {
  menstrual: "#C97B96",
  follicular: "#D4906A",
  ovulatory: "#72AA5A",
  luteal: "#9272C4",
};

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
const WHEEL_R = 84;
const WHEEL_C = 2 * Math.PI * WHEEL_R;
const WHEEL_ARC_OFFSET: Record<Phase, number> = {
  ovulatory: 0,
  luteal: -WHEEL_C / 4,
  menstrual: -WHEEL_C / 2,
  follicular: (-3 * WHEEL_C) / 4,
};

// Day ranges of each phase for the wheel preview (mirrors the phaseForDay
// logic in app/cycle.tsx): menstrual = first periodLength days, follicular =
// up to the day before ovulation, ovulatory = 3 days from mid-cycle,
// luteal = the rest. Clamped so the range is never empty.
function phaseDayRange(phase: Phase, cycleLength: number, periodLength: number): [number, number] {
  const ovulationStart = Math.floor(cycleLength / 2);
  switch (phase) {
    case "menstrual":
      return [1, Math.max(1, periodLength)];
    case "follicular":
      return [periodLength + 1, Math.max(periodLength + 1, ovulationStart - 1)];
    case "ovulatory":
      return [ovulationStart, Math.min(cycleLength, ovulationStart + 2)];
    case "luteal":
      return [Math.min(cycleLength, ovulationStart + 3), cycleLength];
  }
}

const TODAYS_INSIGHT: Record<Phase, string> = {
  menstrual:
    "Your body is doing a lot right now. Keep things light today — gentle movement, warming food and early rest will go a long way.",
  follicular:
    "Your energy is beginning to rise. A good week to start something new and try things that felt like too much last week.",
  ovulatory:
    "You may feel more expressive and connected today. That warmth toward others is peak oestrogen — real, and worth leaning into.",
  luteal:
    "The inner critic gets louder in this phase. When you notice harsh self-talk, try treating it as information rather than truth.",
};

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
        hovered && { backgroundColor: "#F9E9EF", transform: [{ scale: 1.01 }] },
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
  language,
  onPress,
}: {
  mood: (typeof MOODS)[0];
  language: string;
  selected: boolean;
  phaseColor: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={() => {
        onPress();
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
      style={[
        styles.moodChip,
        selected && {
          backgroundColor: phaseColor + "18",
          borderColor: phaseColor,
          borderWidth: 1.5,
        },
      ]}
      activeOpacity={0.75}
    >
      <MoodFace mood={mood.id} size={22} color={selected ? phaseColor : "#b09aa5"} />
      <Text
        style={[
          styles.moodChipText,
          { color: selected ? "#1A0E14" : "#b09aa5" },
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
  language,
  onPress,
}: {
  options: string[];
  language: string;
  selected: string[];
  phaseColor: string;
  onPress: (v: string) => void;
  single?: boolean;
}) {
  return (
    <View style={styles.chipsWrap}>
      {options.map((opt) => {
        const isSelected = selected.includes(opt);

        return (
          <TouchableOpacity
            key={opt}
            style={[
              styles.chip,
              isSelected && {
                backgroundColor: phaseColor + "18",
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
                  color: "#1A0E14",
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
  language,
  onChange,
  rtl,
}: {
  options: string[];
  selected: string;
  phaseColor: string;
  language: string;
  onChange: (value: string) => void;
  rtl: boolean;
}) {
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

  const activeIndex = Math.max(0, options.indexOf(selected));
  const ratio = options.length > 1 ? activeIndex / (options.length - 1) : 0;
  const thumbLeft = rtl ? (1 - ratio) * trackWidth : ratio * trackWidth;

  return (
    <View style={styles.sliderWrap}>
      <View
        ref={trackRef}
        style={styles.sliderTrack}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <View style={[styles.sliderFill, { width: `${ratio * 100}%`, backgroundColor: phaseColor + "40" }]} />
        <View style={[styles.sliderThumb, { left: Math.max(0, thumbLeft - 10), backgroundColor: phaseColor }]} />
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
}: {
  visible: boolean;
  phaseColor: string;
  phase: Phase;
  language: string;
  onClose: () => void;
  onSave: (data: DailyLog) => void;
  initialLog?: DailyLog;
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

  useEffect(() => {
    if (visible) {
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

  const handleSave = () => {
    onSave({
      moods,
      energy: energy ? ENERGY_LEVELS.indexOf(energy) + 1 : 0,
      sleep,
      movement,
      nourishment,
      symptoms,
      notes: note.trim(),
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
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
          isRTL(language) ? { direction: "rtl" } : null,
        ]}
      >
        <View style={styles.handle} />

        <View style={styles.sheetHeader}>
          <Text style={[styles.sheetTitle, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "today_log")}</Text>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            activeOpacity={0.7}
          >
            <Feather name="x" size={18} color="#a8788c" />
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
                onPress={() => setMoods((prev) => toggle(prev, m.id))}
              />
            ))}
          </View>

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "energy")}</Text>

          <DraggableSlider
            options={ENERGY_LEVELS}
            selected={energy || ENERGY_LEVELS[0]}
            phaseColor={phaseColor}
            language={language}
            rtl={isRTL(language)}
            onChange={(value) => setEnergy(value)}
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "sleep")}</Text>

          <DraggableSlider
            options={SLEEP_OPTIONS}
            selected={sleep || SLEEP_OPTIONS[0]}
            phaseColor={phaseColor}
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
            onPress={(v) => setMovement((prev) => toggle(prev, v))}
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "nourishment")}</Text>

          <ChipRow
            options={NOURISHMENT_OPTIONS}
            language={language}
            selected={nourishment}
            phaseColor={phaseColor}
            onPress={(v) => setNourishment((prev) => toggle(prev, v))}
          />

          <Text style={[styles.sheetSection, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translate(language, "symptoms")}</Text>

          <ChipRow
            options={SYMPTOM_OPTIONS}
            language={language}
            selected={symptoms}
            phaseColor={phaseColor}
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

          <View style={styles.noteWrap}>
            <TextInput
              style={[styles.noteInput, isRTL(language) ? { textAlign: "right", writingDirection: "rtl" } : null]}
              value={note}
              onChangeText={setNote}
              placeholder={translate(language, "note_placeholder")}
              placeholderTextColor="#c0a0b0"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: phaseColor }]}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Text style={[styles.saveBtnText, isRTL(language) ? { textAlign: "center", writingDirection: "rtl" } : null]}>{translate(language, "save_log")}</Text>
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
  const { width: windowWidth } = useWindowDimensions();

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

  // Wheel interactivity: hovering the wheel grows it slightly; hovering or
  // tapping a phase tab previews that phase (its arc thickens, the others
  // dim, the centre shows its name and day range). Tap toggles the preview.
  const [previewPhase, setPreviewPhase] = useState<Phase | null>(null);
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
      void saveLog(today, data);
    },
    [saveLog, today],
  );

  if (!ready) return null;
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

  const phaseColor = PHASE_COLORS[currentPhase];
  // Phase shown on the wheel: the previewed one while hovering/tapping a
  // phase tab, otherwise the current phase.
  const shownPhase = previewPhase ?? currentPhase;
  const previewRange = previewPhase
    ? phaseDayRange(previewPhase, settings.cycleLength, settings.periodLength)
    : null;

  // One rotating tip per day, drawn from the phase-aware tip library so the
  // daily tip always matches the current phase and region.
  const phaseTips = getTipsForPhase(currentPhase, settings.region);
  const dayOfYear = Math.floor(
    (Date.UTC(nowLocal.getFullYear(), nowLocal.getMonth(), nowLocal.getDate()) -
      Date.UTC(nowLocal.getFullYear(), 0, 0)) / 86400000,
  );
  const dailyTip = phaseTips.length ? phaseTips[dayOfYear % phaseTips.length] : undefined;

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? translate(settings.language, "greeting_morning") : h < 17 ? translate(settings.language, "greeting_afternoon") : translate(settings.language, "greeting_evening");
  })();

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 8);
  const wheelAngle = ((cycleDay - 1) / settings.cycleLength) * Math.PI * 2 - Math.PI / 2;

  return (
    <View style={[styles.container, isRTL(settings.language) ? { direction: "rtl" } : null]}>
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
            <BrandLockup large />
            <TouchableOpacity onPress={() => setLocaleVisible(true)} style={styles.localeButton}>
              <Feather name="globe" size={13} color="#a8788c" />
              <Text style={styles.localeButtonText}>{(settings.language || "en").toUpperCase()} · {settings.country ? translateCountry(settings.language, settings.country) : translate(settings.language, "choose_country")}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.greeting}>
            {greeting}
            {settings.name ? `, ${settings.name.split(" ")[0]}` : ""}
          </Text>
        </AnimatedCard>

        <View style={{ flexDirection: isDesktop ? "row" : "column", gap: isDesktop ? 24 : 0, alignItems: "flex-start" }}>
        <View style={{ flex: isDesktop ? 1.05 : undefined, width: "100%" }}>
        <AnimatedCard delay={80}>
          <Text style={[styles.sectionLabel, labelTracking(settings.language)]}>{translate(settings.language, "your_cycle")}</Text>

          <View style={styles.cycleCard}>
            <Pressable
              testID="home-wheel"
              accessibilityRole="button"
              accessibilityLabel={translate(settings.language, "your_cycle")}
              onPress={() => router.push("/cycle")}
              onHoverIn={() => animateWheel(1.05)}
              onHoverOut={() => animateWheel(1)}
              style={({ pressed }) => [styles.homeWheelPress, pressed && { opacity: 0.94 }]}
            >
              <Animated.View style={[styles.homeWheel, { transform: [{ scale: wheelScale }] }]}>
                <Svg width={210} height={210} style={styles.homeWheelSvg}>
                  <Circle cx={105} cy={105} r={WHEEL_R} fill="none" stroke="#F5E8EE" strokeWidth={16} />
                  {(["menstrual", "follicular", "ovulatory", "luteal"] as Phase[]).map((phase) => (
                    <Circle
                      key={phase}
                      cx={105}
                      cy={105}
                      r={WHEEL_R}
                      fill="none"
                      stroke={PHASE_COLORS[phase]}
                      strokeWidth={phase === shownPhase ? 21 : 16}
                      strokeLinecap="butt"
                      strokeDasharray={`${WHEEL_C / 4} ${(3 * WHEEL_C) / 4}`}
                      strokeDashoffset={WHEEL_ARC_OFFSET[phase]}
                      opacity={previewPhase && phase !== previewPhase ? 0.4 : 1}
                    />
                  ))}
                </Svg>
                <View
                  pointerEvents="none"
                  style={[
                    styles.homeWheelMarker,
                    {
                      left: 105 + WHEEL_R * Math.cos(wheelAngle) - 4,
                      top: 105 + WHEEL_R * Math.sin(wheelAngle) - 4,
                    },
                  ]}
                />
                <View style={styles.homeWheelCenter}>
                  <Text style={[styles.homeWheelDay, { color: PHASE_COLORS[shownPhase] }]}>{cycleDay}</Text>
                  <Text style={styles.homeWheelDayLabel}>{translate(settings.language, "day_of_cycle")}</Text>
                  <Text style={[styles.homeWheelPhase, { color: PHASE_COLORS[shownPhase] }]}>{translate(settings.language, shownPhase)}</Text>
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
                  onHoverIn={() => setPreviewPhase(phase)}
                  onHoverOut={() => setPreviewPhase(null)}
                  onPress={() => setPreviewPhase((p) => (p === phase ? null : phase))}
                  style={[styles.homePhaseTab, shownPhase === phase && { backgroundColor: PHASE_COLORS[phase] + "18", borderColor: PHASE_COLORS[phase] }]}
                >
                  <View style={[styles.homePhaseDot, { backgroundColor: PHASE_COLORS[phase] }]} />
                  <Text style={[styles.homePhaseText, shownPhase === phase && { color: PHASE_COLORS[phase] }]} numberOfLines={1}>
                    {translate(settings.language, phase)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.homeWheelHint}>{translate(settings.language, "cycle_day_description", { day: cycleDay })}</Text>
          </View>
        </AnimatedCard>

        <AnimatedCard delay={160}>
          <Text style={[styles.sectionLabel, labelTracking(settings.language)]}>{translate(settings.language, "today_insight")}</Text>

          <View style={styles.insightCard}>
            <View
              style={[styles.insightAccent, { backgroundColor: phaseColor }]}
            />
            <Text style={styles.insightText}>
              {translate(settings.language, `insight_${currentPhase}`) === `insight_${currentPhase}` ? TODAYS_INSIGHT[currentPhase] : translate(settings.language, `insight_${currentPhase}`)}
            </Text>
          </View>
        </AnimatedCard>

        </View>
        <View style={{ flex: isDesktop ? 1 : undefined, width: "100%" }}>
        <AnimatedCard delay={220}>
          <Hoverable style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 18, padding: 14, marginBottom: 20, marginRight: !isLogged ? 64 : 0 }} onPress={() => router.push("/report")} accessibilityRole="button" testID="reports-row">
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: "#F5E8EE", alignItems: "center", justifyContent: "center" }}>
              <Feather name="bar-chart-2" size={17} color="#C97B96" />
            </View>
            <Text style={{ flex: 1, color: "#2E1A24", fontFamily: FONT_BOLD, fontSize: 13 }}>{translate(settings.language, "reports")}</Text>
            <Feather name="chevron-right" size={18} color="#C97B96" />
          </Hoverable>
        </AnimatedCard>

        <AnimatedCard delay={240}>
          <Text style={[styles.sectionLabel, labelTracking(settings.language)]}>{translate(settings.language, "nav_pillars")}</Text>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
            {(["Movement", "Mind", "Nourishment"] as const).map((pillar) => (
              <Hoverable key={pillar} style={{ flex: 1, padding: 12, alignItems: "center", backgroundColor: "#fff", borderRadius: 18 }} onPress={() => router.push("/pillars")}>
                <Text style={{ color: "#2E1A24", fontFamily: FONT_MEDIUM, fontSize: 12 }}>{translate(settings.language, pillar.toLowerCase()).toUpperCase()}</Text>
              </Hoverable>
            ))}
          </View>
          <TipLibrary phase={currentPhase} region={settings.region} language={settings.language} compact />
        </AnimatedCard>

        <AnimatedCard delay={280}>
          <Hoverable style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#F5E8EE", borderRadius: 18, padding: 12, marginRight: !isLogged ? 64 : 0 }} onPress={() => router.push("/community")}>
            <Image source={require("../assets/design-reference/community-three-women.png")} style={{ width: 60, height: 60 }} resizeMode="contain" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#2E1A24", fontFamily: FONT_BOLD, fontSize: 14 }}>{translate(settings.language, "nav_community")}</Text>
              <Text style={{ color: "#8e7480", fontFamily: FONT_BODY, fontSize: 12 }}>{translate(settings.language, "articles_intro")}</Text>
            </View>
            <Feather name="chevron-right" size={18} color="#C97B96" />
          </Hoverable>
        </AnimatedCard>

        {dailyTip ? (
          <AnimatedCard delay={300}>
            <Text style={[styles.sectionLabel, labelTracking(settings.language)]}>{translate(settings.language, "daily_care")}</Text>
            <TipCard tip={dailyTip} language={settings.language} compact phase={currentPhase} />
          </AnimatedCard>
        ) : null}

        <AnimatedCard delay={320}>
          <Text style={[styles.sectionLabel, labelTracking(settings.language)]}>{translate(settings.language, "daily_log")}</Text>

          <View style={styles.logCard}>
            {isLogged ? (
              <>
                <View style={styles.logStatusRow}>
                  <View
                    style={[
                      styles.logStatusDot,
                      { backgroundColor: "#72AA5A" },
                    ]}
                  />
                  <Text style={[styles.logStatus, { color: "#72AA5A" }]}>
                    {translate(settings.language, "checked_in")}
                  </Text>
                </View>

                <Text style={styles.logSummaryLine}>
                  {existingLog?.moods?.length
                    ? existingLog.moods.slice(0, 3).map((moodId: string) => {
                        const mood = MOODS.find((item) => item.id === moodId);
                        return mood ? translateOption(settings.language, mood.label) : moodId;
                      }).join(", ")
                    : translate(settings.language, "log_saved")}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.logUpdateBtn,
                    { borderColor: phaseColor + "50" },
                  ]}
                  onPress={() => {
                    setModalVisible(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="edit-2"
                    size={12}
                    color={phaseColor}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.logUpdateText, { color: phaseColor }]}>
                    {translate(settings.language, "update_log")}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.logStatusRow}>
                  <View
                    style={[
                      styles.logStatusDot,
                      { backgroundColor: "#c0a0b0" },
                    ]}
                  />
                  <Text style={styles.logStatusEmpty}>{translate(settings.language, "not_logged")}</Text>

                  <View
                    style={[
                      styles.checkInBadge,
                      { backgroundColor: phaseColor + "14" },
                    ]}
                  >
                    <Text style={[styles.checkInText, { color: phaseColor }]}>
                      {translate(settings.language, "check_in")}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.logBtn, { backgroundColor: phaseColor }]}
                  onPress={() => {
                    setModalVisible(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                  activeOpacity={0.88}
                >
                  <Feather
                    name="plus"
                    size={16}
                    color="#fff"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.logBtnText}>{translate(settings.language, "log_today")}</Text>
                </TouchableOpacity>

                <Text style={styles.logHint}>
                  {translate(settings.language, "log_hint")}
                </Text>
              </>
            )}
          </View>
        </AnimatedCard>
        </View>
        </View>
      </ScrollView>

      {!isLogged && (
        <View
          style={[
            styles.fabWrap,
            {
              bottom: Platform.OS === "web" ? 88 : 68 + insets.bottom,
              right: isDesktop ? Math.max(20, (windowWidth - DESKTOP_MAX_WIDTH) / 2 + 20) : 20,
            },
          ]}
        >
          <TouchableOpacity
            testID="home-fab"
            style={[styles.fab, { backgroundColor: phaseColor }]}
            onPress={() => {
              setModalVisible(true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }}
            activeOpacity={0.88}
          >
            <Feather name="plus" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      <Modal visible={localeVisible} transparent animationType="fade" onRequestClose={() => setLocaleVisible(false)}>
        <View style={styles.localeBackdrop}>
          <View style={[styles.localeSheet, isRTL(settings.language) ? { direction: "rtl" } : null]}>
            <View style={styles.localeHeader}>
              <Text style={styles.localeTitle}>{translate(settings.language, "language_country")}</Text>
              <TouchableOpacity onPress={() => setLocaleVisible(false)}><Feather name="x" size={20} color="#a8788c" /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.localeSection}>{translate(settings.language, "choose_language")}</Text>
              {LANGUAGES.map((item) => (
                <TouchableOpacity key={item.code} style={styles.localeOption} onPress={() => updateSettings({ language: item.code })}>
                  <Text style={styles.localeOptionText}>{item.label}</Text>
                  {settings.language === item.code ? <Feather name="check" size={17} color="#C97B96" /> : null}
                </TouchableOpacity>
              ))}
              <Text style={styles.localeSection}>{translate(settings.language, "choose_country")}</Text>
              {COUNTRIES.map((country) => (
                <TouchableOpacity key={country} style={styles.localeOption} onPress={() => updateSettings({ country, region: country })}>
                  <Text style={[styles.localeOptionText, isRTL(settings.language) ? { textAlign: "right", writingDirection: "rtl" } : null]}>{translateCountry(settings.language, country)}</Text>
                  {settings.country === country ? <Feather name="check" size={17} color="#C97B96" /> : null}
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
  localeButton: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 20, backgroundColor: "#fff", marginBottom: 7 },
  localeButtonText: { fontFamily: FONT_MEDIUM, fontSize: 9, color: "#a8788c", maxWidth: 125 },
  localeBackdrop: { flex: 1, backgroundColor: "rgba(26,16,21,0.35)", justifyContent: "center", padding: 18 },
  localeSheet: { maxHeight: "85%", backgroundColor: "#fdf6f4", borderRadius: 22, padding: 18 },
  localeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  localeTitle: { fontFamily: FONT_BOLD, fontSize: 17, color: "#1A0E14" },
  localeSection: { fontFamily: FONT_BOLD, fontSize: 10, letterSpacing: 1.4, color: "#a8788c", marginTop: 14, marginBottom: 5 },
  localeOption: { minHeight: 39, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#eddde5", paddingVertical: 7 },
  localeOptionText: { fontFamily: FONT_BODY, fontSize: 13, color: "#5b4550" },
  localeDone: { backgroundColor: "#C97B96", borderRadius: 14, padding: 12, alignItems: "center", marginTop: 12 },
  localeDoneText: { fontFamily: FONT_BOLD, color: "#fff", fontSize: 13 },
  container: { flex: 1, backgroundColor: "#fdf6f4" },
  scroll: { flex: 1 },

  wordmark: {
    fontFamily: FONT_HEADING,
    fontSize: 34,
    color: "#1A0E14",
    letterSpacing: 2,
    lineHeight: 38,
    marginBottom: 4,
  },
  greeting: {
    fontFamily: FONT_BODY,
    fontSize: 14,
    color: "#a8788c",
    marginBottom: 24,
  },

  sectionLabel: {
    fontFamily: FONT_BOLD,
    fontSize: 9,
    letterSpacing: 2.5,
    color: "#c0a0b0",
    textTransform: "uppercase",
    marginBottom: 10,
    marginLeft: 2,
  },

  cycleCard: {
    backgroundColor: "#fff",
    borderRadius: 22,
    marginBottom: 20,
    paddingTop: 16,
    paddingHorizontal: 14,
    paddingBottom: 14,
    alignItems: "center",
    shadowColor: "#C97B96",
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  homeWheel: { width: 210, height: 210, alignItems: "center", justifyContent: "center" },
  homeWheelPress: { width: 210, height: 210 },
  homeWheelSvg: { position: "absolute" },
  homeWheelMarker: { position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: "#1A0E14", borderWidth: 2, borderColor: "#fff", zIndex: 3 },
  homeWheelCenter: { width: 140, height: 140, borderRadius: 70, backgroundColor: "#FDF6F4", alignItems: "center", justifyContent: "center" },
  homeWheelDay: { fontFamily: FONT_HEADING, fontSize: 55, lineHeight: 59 },
  homeWheelDayLabel: { fontFamily: FONT_BOLD, fontSize: 8, letterSpacing: 1.4, color: "#b09aa5" },
  homeWheelPhase: { fontFamily: FONT_BOLD, fontSize: 12, marginTop: 6 },
  homeWheelLength: { fontFamily: FONT_BODY, fontSize: 10, color: "#a8788c", marginTop: 2 },
  homePhaseTabs: { flexDirection: "row", width: "100%", gap: 5, marginTop: 12 },
  homePhaseTab: { flex: 1, minHeight: 34, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, borderRadius: 11, borderWidth: 1, borderColor: "#f0e2e8", backgroundColor: "#fff", paddingHorizontal: 2, paddingVertical: 5 },
  homePhaseDot: { width: 5, height: 5, borderRadius: 3 },
  homePhaseText: { color: "#8e7480", fontFamily: FONT_MEDIUM, fontSize: 8, textAlign: "center" },
  homeWheelHint: { fontFamily: FONT_BODY, fontSize: 10, lineHeight: 15, color: "#a8788c", textAlign: "center", marginTop: 9 },
  cycleCardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 22,
    gap: 0,
  },
  dayBlock: { alignItems: "center", minWidth: 80 },
  dayNumber: {
    fontFamily: FONT_HEADING,
    fontSize: 72,
    lineHeight: 78,
  },
  dayLabel: {
    fontFamily: FONT_BOLD,
    fontSize: 8,
    letterSpacing: 2,
    color: "#c0a0b0",
    textTransform: "uppercase",
    marginTop: -4,
  },
  divider: { width: 1, height: 90, marginHorizontal: 20 },
  phaseBlock: { flex: 1, gap: 4 },
  phaseName: { fontFamily: FONT_BOLD, fontSize: 18 },
  cycleLength: {
    fontFamily: FONT_BODY,
    fontSize: 11,
    color: "#a8788c",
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
    fontFamily: FONT_HEADING,
    fontSize: 15,
    color: "#2E1A24",
    marginTop: 2,
  },
  phaseEnergy: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    color: "#a8788c",
  },

  insightCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
    gap: 14,
    shadowColor: "#C97B96",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  insightAccent: { width: 3, borderRadius: 2, flexShrink: 0 },
  insightText: {
    fontFamily: FONT_BODY,
    fontSize: 14,
    color: "#2E1A24",
    lineHeight: 24,
    fontStyle: "italic",
    flex: 1,
  },

  planCard: {
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 6,
    marginBottom: 20,
    shadowColor: "#C97B96",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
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
    color: "#2E1A24",
  },
  planDivider: {
    height: 1,
    backgroundColor: "#F5E8EE",
    marginHorizontal: 16,
  },

  logCard: {
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 22,
    marginBottom: 20,
    shadowColor: "#C97B96",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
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
    color: "#b09aa5",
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
    color: "#c0a0b0",
    textAlign: "center",
  },
  logSummaryLine: {
    fontFamily: FONT_BODY,
    fontSize: 14,
    color: "#2E1A24",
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
    backgroundColor: "#eddde5",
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
    color: "#1A0E14",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F5E8EE",
    alignItems: "center",
    justifyContent: "center",
  },

  sheetSection: {
    fontFamily: FONT_BOLD,
    fontSize: 9,
    letterSpacing: 2.5,
    color: "#c0a0b0",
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
    backgroundColor: "#fdf6f4",
    borderWidth: 1,
    borderColor: "#eddde5",
  },
  moodChipText: {
    fontFamily: FONT_BODY,
    fontSize: 12,
  },
  sliderWrap: { height: 58, justifyContent: "flex-start", marginBottom: 8, position: "relative" },
  // The track spans exactly between the first and last label centres (10%
  // insets), so the thumb sits above the active label at every step.
  sliderTrack: { position: "absolute", left: "10%", right: "10%", top: 7, height: 4, backgroundColor: "#F5E8EE", borderRadius: 2 },
  sliderFill: { height: 4, borderRadius: 2, position: "absolute", left: 0, top: 0 },
  sliderThumb: { position: "absolute", top: -8, width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: "#fff", elevation: 2 },
  // Labels sit below the track: the track is absolutely positioned, so
  // without this margin the labels rendered at the same height as the
  // track and the thumb covered the first label ("Very low" read as
  // "ery low", "Poor" lost its P).
  sliderPoints: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginTop: 24 },
  sliderPoint: { flex: 1, alignItems: "center", gap: 5, minWidth: 0 },
  sliderLabel: { color: "#a8788c", fontFamily: FONT_BODY, fontSize: 8, textAlign: "center", lineHeight: 11 },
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
    backgroundColor: "#fdf6f4",
    borderWidth: 1,
    borderColor: "#eddde5",
  },
  chipText: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    color: "#a8788c",
  },
  noteWrap: {
    marginHorizontal: 24,
    backgroundColor: "#fdf6f4",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#eddde5",
    marginBottom: 4,
  },
  noteInput: {
    fontFamily: FONT_BODY,
    fontSize: 14,
    color: "#1A0E14",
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
