import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import BrandLockup from "@/components/BrandLockup";
import { LANGUAGES, translate, isRTL } from "@/lib/i18n";
import { landingText } from "@/lib/landingI18n";
import type { Phase } from "@/context/CycleContext";
import { PHASE_THEME } from "@/lib/phaseTheme";
import { phaseArc,phaseForCycleDay } from "@/lib/cycleCalendar";

// ─── Moonii onboarding site ──────────────────────────────────────────────────
// The public landing/intro experience Mandeep asked for alongside the app.
// It is shown only to signed-out visitors (see app/index.tsx routing):
// signed-in and onboarded users never see it, and every call to action
// leads into the existing registration/onboarding flow unchanged.
// Design: Mandeep's spec — exact palette, Cormorant Garamond Italic +
// DM Sans, lowercase italic wordmark, the approved Community artwork,
// and the same SVG cycle-wheel language as Home/Cycle.

const PHASES: Phase[] = ["menstrual", "follicular", "ovulatory", "luteal"];
const PHASE_COLORS: Record<Phase, string> = {
  menstrual: "#C97B96",
  follicular: "#B8CEC0",
  ovulatory: "#DFE0B0",
  luteal: "#E5C4B5",
};
// Same arc geometry as the Home wheel: an SVG circle starts at
// 3 o'clock and runs clockwise, so each dash offset rotates its
// quarter-arc into place; butt caps make the arcs meet exactly.
const ARC_OFFSET_FRACTION: Record<Phase, number> = {
  ovulatory: 0,
  luteal: -0.25,
  menstrual: -0.5,
  follicular: -0.75,
};
const PHASE_DAYS_KEY: Record<Phase, string> = {
  menstrual: "phaseMenstrualDays",
  follicular: "phaseFollicularDays",
  ovulatory: "phaseOvulatoryDays",
  luteal: "phaseLutealDays",
};
const PHASE_LINE_KEY: Record<Phase, string> = {
  menstrual: "phaseMenstrualLine",
  follicular: "phaseFollicularLine",
  ovulatory: "phaseOvulatoryLine",
  luteal: "phaseLutealLine",
};

function FadeIn({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: any;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 560,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 520,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, opacity, translateY]);
  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

function CtaButton({
  label,
  onPress,
  variant = "primary",
  testID,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "ghost" | "light";
  testID?: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.cta,
        variant === "primary" && styles.ctaPrimary,
        variant === "ghost" && styles.ctaGhost,
        variant === "light" && styles.ctaLight,
        hovered && { transform: [{ scale: 1.02 }] },
        pressed && { opacity: 0.88 },
      ]}
    >
      <Text
        style={[
          styles.ctaText,
          variant === "ghost" && styles.ctaTextGhost,
          variant === "light" && styles.ctaTextLight,
        ]}
      >
        {label}
      </Text>
      {variant !== "ghost" ? (
        <Feather
          name="arrow-right"
          size={16}
          color={variant === "light" ? "#2E1A24" : "#FFFFFF"}
        />
      ) : null}
    </Pressable>
  );
}

export default function OnboardingSite({
  language,
  onLanguageChange,
  onBegin,
  onSignIn,
}: {
  language: string;
  onLanguageChange: (language: string) => void;
  onBegin: () => void;
  onSignIn: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const medium = width >= 640;
  const rtl = isRTL(language);
  const t = (key: string) => landingText(language, key);
  const app = (key: string) => translate(language, key);

  const [previewPhase, setPreviewPhase] = useState<Phase>("follicular");
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const currentLanguage =
    LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];
  const wheelScale = useRef(new Animated.Value(1)).current;
  const animateWheel = useCallback(
    (to: number) => {
      Animated.timing(wheelScale, {
        toValue: to,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [wheelScale],
  );

  const wheelSize = Math.min(330, Math.max(240, width - 72));
  const ringR = wheelSize * 90 / 260;
  const ringC = 2 * Math.PI * ringR;
  const centre = wheelSize / 2;

  const pillars = [
    {
      key: "movement",
      icon: "activity" as const,
      color: "#D4906A",
      line: t("pillarMovementLine"),
    },
    { key: "mind", icon: "moon" as const, color: "#9272C4", line: t("pillarMindLine") },
    {
      key: "nourishment",
      icon: "coffee" as const,
      color: "#72AA5A",
      line: t("pillarNourishmentLine"),
    },
  ];
  const steps = [
    { title: t("step1Title"), body: t("step1Body"), color: "#C97B96" },
    { title: t("step2Title"), body: t("step2Body"), color: "#D4906A" },
    { title: t("step3Title"), body: t("step3Body"), color: "#9272C4" },
  ];

  return (
    <ScrollView
      style={[styles.screen,{backgroundColor:PHASE_THEME[previewPhase].bg}]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + (Platform.OS === "web" ? 28 : 16) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <BrandLockup large />
        <View style={styles.headerActions}>
          <View style={styles.langMenuWrap}>
            <Pressable
              testID="landing-lang-menu"
              accessibilityRole="button"
              accessibilityLabel={app("choose_language")}
              accessibilityState={{ expanded: langMenuOpen }}
              onPress={() => setLangMenuOpen((open) => !open)}
              style={({ pressed }) => [
                styles.langMenuButton,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Feather name="globe" size={15} color="#8F7180" />
              <Text style={styles.langMenuButtonText}>
                {currentLanguage.label}
              </Text>
              <Feather
                name={langMenuOpen ? "chevron-up" : "chevron-down"}
                size={15}
                color="#8F7180"
              />
            </Pressable>
            {langMenuOpen ? (
              <View style={styles.langMenu}>
                {LANGUAGES.map((item) => (
                  <Pressable
                    key={item.code}
                    testID={`landing-lang-${item.code}`}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: language === item.code }}
                    onPress={() => {
                      onLanguageChange(item.code);
                      setLangMenuOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.langMenuItem,
                      language === item.code && styles.langMenuItemActive,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langMenuItemText,
                        language === item.code &&
                          styles.langMenuItemTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {language === item.code ? (
                      <Feather name="check" size={15} color="#C97B96" />
                    ) : null}
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
          <Pressable
            testID="landing-sign-in"
            accessibilityRole="button"
            accessibilityLabel={app("authSignIn")}
            onPress={onSignIn}
            style={({ pressed }) => [styles.signInLink, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.signInLinkText}>{app("authSignIn")}</Text>
          </Pressable>
        </View>
      </View>

      {/* Hero */}
      <View style={[styles.hero, wide && styles.heroWide]}>
        <FadeIn style={[styles.heroText, wide && styles.heroTextWide]}>
          <Text style={[styles.eyebrow, wide && styles.alignLeft]}>
            {t("heroEyebrow").toUpperCase()}
          </Text>
          <Text style={[styles.heroTitle, wide && styles.heroTitleWide]}>
            {app("authTitle")}
          </Text>
          <Text style={[styles.heroBody, wide && styles.alignLeft]}>{t("heroBody")}</Text>
          <View style={[styles.heroCtas, wide && styles.heroCtasWide]}>
            <CtaButton label={t("ctaBegin")} onPress={onBegin} testID="landing-begin" />
            <CtaButton label={app("authSignIn")} onPress={onSignIn} variant="ghost" />
          </View>
          <Text style={[styles.heroNote, wide && styles.alignLeft]}>{t("heroNote")}</Text>
        </FadeIn>

        <FadeIn delay={120} style={styles.heroWheelWrap}>
          <Pressable
            testID="landing-wheel"
            accessibilityRole="button"
            accessibilityLabel={t("previewHint")}
            onHoverIn={() => animateWheel(1.03)}
            onHoverOut={() => animateWheel(1)}
            onPress={() => {
              const next =
                PHASES[(PHASES.indexOf(previewPhase) + 1) % PHASES.length];
              setPreviewPhase(next);
            }}
          >
            <Animated.View
              style={{
                width: wheelSize,
                height: wheelSize,
                transform: [{ scale: wheelScale }],
              }}
            >
              <Svg width={wheelSize} height={wheelSize} style={styles.wheelSvg}>
                <Circle
                  cx={centre}
                  cy={centre}
                  r={ringR}
                  fill="none"
                  stroke="#F5E8EE"
                  strokeWidth={wheelSize*36/260}
                />
                {PHASES.map((phase) => (
                  <Circle
                    key={phase}
                    cx={centre}
                    cy={centre}
                    r={ringR}
                    fill="none"
                    stroke={PHASE_THEME[phase].accent}
                    strokeWidth={phase === previewPhase ? wheelSize*36/260 : wheelSize*32/260}
                    strokeLinecap="butt"
                    strokeDasharray={phaseArc(phase,28,5,ringC).dasharray}
                    strokeDashoffset={ARC_OFFSET_FRACTION[phase] * ringC}
                    opacity={phase === previewPhase ? 1 : 0.45}
                  />
                ))}
              {Array.from({length:28},(_,i)=>{const a=i/28*Math.PI*2-Math.PI/2,p=phaseForCycleDay(i+1,28,5),r=wheelSize*122/260;return <Circle key={i} cx={centre+r*Math.cos(a)} cy={centre+r*Math.sin(a)} r={3.2} fill={PHASE_THEME[p].accent} opacity={p===previewPhase?1:0.4}/>;})}
              </Svg>
              <View style={styles.wheelCentre} pointerEvents="none">
                <Text
                  style={[styles.wheelPhase, { color: PHASE_THEME[previewPhase].ink }]}
                >
                  {app(previewPhase)}
                </Text>
                <Text style={styles.wheelDays}>{t(PHASE_DAYS_KEY[previewPhase])}</Text>
                <Text style={styles.wheelLine}>{t(PHASE_LINE_KEY[previewPhase])}</Text>
              </View>
            </Animated.View>
          </Pressable>
          <View style={styles.phaseTabs}>
            {PHASES.map((phase) => (
              <Pressable
                key={phase}
                testID={`landing-phase-${phase}`}
                accessibilityRole="button"
                accessibilityLabel={app(phase)}
                accessibilityState={{ selected: previewPhase === phase }}
                onHoverIn={() => setPreviewPhase(phase)}
                onPress={() => setPreviewPhase(phase)}
                style={[
                  styles.phaseTab,
                  previewPhase === phase && {
                    backgroundColor: PHASE_THEME[phase].accent + "18",
                    borderColor: PHASE_THEME[phase].accent,
                  },
                ]}
              >
                <View
                  style={[styles.phaseDot, { backgroundColor: PHASE_THEME[phase].accent }]}
                />
                <Text
                  style={[
                    styles.phaseTabText,
                    previewPhase === phase && { color: PHASE_THEME[phase].ink },
                  ]}
                  numberOfLines={1}
                >
                  {app(phase)}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.previewHint}>{t("previewHint")}</Text>
        </FadeIn>
      </View>

      {/* Phases */}
      <FadeIn delay={80}>
        <Text style={styles.sectionTitle}>{t("phasesTitle")}</Text>
        <Text style={styles.sectionBody}>{t("phasesBody")}</Text>
        <View style={styles.cardGrid}>
          {PHASES.map((phase) => (
            <Pressable
              key={phase}
              accessibilityRole="button"
              accessibilityLabel={app(phase)}
              onHoverIn={() => setPreviewPhase(phase)}
              onPress={() => setPreviewPhase(phase)}
              style={[
                styles.phaseCard,
                medium && styles.phaseCardMedium,
                wide && styles.phaseCardWide,
                previewPhase === phase && { borderColor: PHASE_THEME[phase].accent },
              ]}
            >
              <View
                style={[styles.phaseAccent, { backgroundColor: PHASE_THEME[phase].accent }]}
              />
              <Text style={[styles.phaseCardName, { color: PHASE_THEME[phase].ink }]}>
                {app(phase)}
              </Text>
              <Text style={styles.phaseCardDays}>{t(PHASE_DAYS_KEY[phase])}</Text>
              <Text style={styles.cardBody}>{t(PHASE_LINE_KEY[phase])}</Text>
            </Pressable>
          ))}
        </View>
      </FadeIn>

      {/* Pillars */}
      <FadeIn delay={80}>
        <Text style={styles.sectionTitle}>{t("pillarsTitle")}</Text>
        <Text style={styles.sectionBody}>{t("pillarsBody")}</Text>
        <View style={styles.cardGrid}>
          {pillars.map((pillar) => (
            <View
              key={pillar.key}
              style={[
                styles.pillarCard,
                medium && styles.pillarCardMedium,
              ]}
            >
              <View
                style={[styles.pillarIcon, { backgroundColor: pillar.color + "1A" }]}
              >
                <Feather name={pillar.icon} size={20} color={pillar.color} />
              </View>
              <Text style={styles.pillarName}>
                {app(pillar.key).toUpperCase()}
              </Text>
              <Text style={styles.cardBody}>{pillar.line}</Text>
            </View>
          ))}
        </View>
      </FadeIn>

      {/* How it works */}
      <FadeIn delay={80}>
        <Text style={styles.sectionTitle}>{t("howTitle")}</Text>
        <View style={styles.cardGrid}>
          {steps.map((step, index) => (
            <View
              key={step.title}
              style={[styles.stepCard, medium && styles.pillarCardMedium]}
            >
              <Text style={[styles.stepNumber, { color: step.color }]}>
                {index + 1}
              </Text>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.cardBody}>{step.body}</Text>
            </View>
          ))}
        </View>
      </FadeIn>

      {/* Community */}
      <FadeIn delay={80}>
        <View style={[styles.communityCard, medium && styles.communityCardWide]}>
          <Image
            source={require("../assets/design-reference/community-three-women.png")}
            style={styles.communityImage}
            resizeMode="contain"
            accessibilityLabel={app("nav_community")}
          />
          <View style={styles.communityText}>
            <Text style={styles.communityTitle}>{app("nav_community")}</Text>
            <Text style={styles.cardBody}>{t("communityBody")}</Text>
            <View style={styles.comingSoonPill}>
              <Text style={styles.comingSoonText}>{app("articles_coming_soon")}</Text>
            </View>
          </View>
        </View>
      </FadeIn>

      {/* Trust + languages */}
      <FadeIn delay={80}>
        <View style={styles.cardGrid}>
          <View style={[styles.trustCard, medium && styles.trustCardMedium]}>
            <Feather name="lock" size={20} color="#C97B96" />
            <Text style={styles.trustTitle}>{t("trustTitle")}</Text>
            <Text style={styles.cardBody}>{t("trustBody")}</Text>
          </View>
          <View style={[styles.trustCard, medium && styles.trustCardMedium]}>
            <Feather name="globe" size={20} color="#9272C4" />
            <Text style={styles.trustTitle}>17</Text>
            <Text style={styles.cardBody}>{t("languagesLine")}</Text>
          </View>
        </View>
      </FadeIn>

      {/* Final CTA */}
      <FadeIn delay={80}>
        <View style={styles.finalCard}>
          <Text style={styles.finalWordmark}>moonii</Text>
          <Text style={styles.finalTitle}>{t("finalTitle")}</Text>
          <Text style={styles.finalBody}>{t("finalBody")}</Text>
          <CtaButton
            label={t("ctaBegin")}
            onPress={onBegin}
            variant="light"
            testID="landing-begin-final"
          />
        </View>
        <Text style={styles.footerNote}>{t("footerNote")}</Text>
      </FadeIn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FDF6F4" },
  content: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingBottom: 56,
  },
  header: {
    position: "relative",
    zIndex: 100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 36,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 16 },
  langMenuWrap: { position: "relative", zIndex: 50 },
  langMenuButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EADBE2",
    backgroundColor: "#FFFFFF",
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  langMenuButtonText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    color: "#2E1A24",
  },
  langMenu: {
    position: "absolute",
    zIndex: 100,
    top: 44,
    right: 0,
    width: 300,
    flexDirection: "row",
    flexWrap: "wrap",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#EADBE2",
    backgroundColor: "#FFFFFF",
    paddingVertical: 6,
    shadowColor: "#2E1A24",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  langMenuItem: {
    flexBasis: "50%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  langMenuItemActive: { backgroundColor: "#F5E8EE" },
  langMenuItemText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 14,
    color: "#5B4550",
  },
  langMenuItemTextActive: { color: "#2E1A24", fontFamily: "DMSans_700Bold" },
  signInLink: { paddingVertical: 8, paddingHorizontal: 4 },
  signInLinkText: {
    fontFamily: "DMSans_700Bold",
    fontSize: 14,
    color: "#C97B96",
  },
  hero: { alignItems: "center", marginBottom: 64 },
  heroWide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 48,
  },
  heroText: { alignItems: "center", maxWidth: 560 },
  heroTextWide: { alignItems: "flex-start", flex: 1 },
  eyebrow: {
    fontFamily: "DMSans_700Bold",
    fontSize: 10,
    letterSpacing: 2.5,
    color: "#C97B96",
    marginBottom: 16,
    textAlign: "center",
  },
  heroTitle: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 42,
    lineHeight: 50,
    color: "#1A0E14",
    textAlign: "center",
    marginBottom: 18,
  },
  heroTitleWide: { fontSize: 56, lineHeight: 64, textAlign: "left" },
  heroBody: {
    fontFamily: "DMSans_400Regular",
    fontSize: 16,
    lineHeight: 26,
    color: "#5B4550",
    textAlign: "center",
    marginBottom: 28,
  },
  heroCtas: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
    marginBottom: 16,
  },
  heroCtasWide: { justifyContent: "flex-start" },
  alignLeft: { textAlign: "left", alignSelf: "flex-start" },
  heroNote: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: "#A78C99",
    textAlign: "center",
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 54,
    paddingHorizontal: 28,
    borderRadius: 30,
  },
  ctaPrimary: {
    backgroundColor: "#C97B96",
    shadowColor: "#C97B96",
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  ctaGhost: { borderWidth: 1, borderColor: "#EADBE2", backgroundColor: "#FFFFFF" },
  ctaLight: { backgroundColor: "#FDF6F4" },
  ctaText: { fontFamily: "DMSans_700Bold", fontSize: 15, color: "#FFFFFF" },
  ctaTextGhost: { color: "#2E1A24" },
  ctaTextLight: { color: "#2E1A24" },
  heroWheelWrap: { alignItems: "center", marginTop: 40 },
  wheelSvg: { position: "absolute" },
  wheelCentre: {
    position: "absolute",
    top: "21%",
    left: "21%",
    right: "21%",
    bottom: "21%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  wheelPhase: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 30,
    lineHeight: 34,
    textAlign: "center",
  },
  wheelDays: {
    fontFamily: "DMSans_700Bold",
    fontSize: 10,
    letterSpacing: 1.4,
    color: "#A78C99",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 8,
  },
  wheelLine: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    lineHeight: 17,
    color: "#5B4550",
    textAlign: "center",
  },
  phaseTabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
    marginTop: 20,
    maxWidth: 420,
  },
  phaseTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F0E2E8",
    backgroundColor: "#FFFFFF",
  },
  phaseDot: { width: 6, height: 6, borderRadius: 3 },
  phaseTabText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
    color: "#8E7480",
  },
  previewHint: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: "#B09AA5",
    marginTop: 10,
    textAlign: "center",
  },
  sectionTitle: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 36,
    lineHeight: 42,
    color: "#1A0E14",
    textAlign: "center",
    marginTop: 24,
    marginBottom: 12,
  },
  sectionBody: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    lineHeight: 25,
    color: "#5B4550",
    textAlign: "center",
    maxWidth: 640,
    alignSelf: "center",
    marginBottom: 28,
  },
  cardGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginBottom: 40,
  },
  cardBody: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    lineHeight: 22,
    color: "#5B4550",
  },
  phaseCard: {
    flexBasis: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#F0E2E8",
    padding: 20,
    shadowColor: "#C97B96",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  phaseCardMedium: { flexBasis: "48%", flexGrow: 1 },
  phaseCardWide: { flexBasis: "23%", flexGrow: 1 },
  phaseAccent: { width: 34, height: 4, borderRadius: 2, marginBottom: 14 },
  phaseCardName: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 26,
    lineHeight: 30,
  },
  phaseCardDays: {
    fontFamily: "DMSans_700Bold",
    fontSize: 10,
    letterSpacing: 1.4,
    color: "#A78C99",
    marginTop: 4,
    marginBottom: 10,
  },
  pillarCard: {
    flexBasis: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#F0E2E8",
    padding: 22,
    alignItems: "flex-start",
    shadowColor: "#C97B96",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  pillarCardMedium: { flexBasis: "31%", flexGrow: 1 },
  pillarIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  pillarName: {
    fontFamily: "DMSans_700Bold",
    fontSize: 12,
    letterSpacing: 2,
    color: "#2E1A24",
    marginBottom: 8,
  },
  stepCard: {
    flexBasis: "100%",
    backgroundColor: "#F5E8EE",
    borderRadius: 22,
    padding: 22,
  },
  stepNumber: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 44,
    lineHeight: 48,
    marginBottom: 8,
  },
  stepTitle: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 21,
    color: "#2E1A24",
    marginBottom: 8,
  },
  communityCard: {
    backgroundColor: "#F5E8EE",
    borderRadius: 26,
    padding: 26,
    alignItems: "center",
    marginBottom: 40,
  },
  communityCardWide: { flexDirection: "row", gap: 32, padding: 36 },
  communityImage: { width: 210, height: 210 },
  communityText: { flex: 1, alignItems: "center", marginTop: 16 },
  communityTitle: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 34,
    lineHeight: 40,
    color: "#2E1A24",
    marginBottom: 10,
    textAlign: "center",
  },
  comingSoonPill: {
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
  },
  comingSoonText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: "#C97B96",
  },
  trustCard: {
    flexBasis: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#F0E2E8",
    padding: 22,
    gap: 10,
  },
  trustCardMedium: { flexBasis: "48%", flexGrow: 1 },
  trustTitle: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 28,
    lineHeight: 32,
    color: "#1A0E14",
  },
  finalCard: {
    backgroundColor: "#2E1A24",
    borderRadius: 28,
    paddingVertical: 48,
    paddingHorizontal: 28,
    alignItems: "center",
    marginTop: 8,
  },
  finalWordmark: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: 1,
    color: "#F5E8EE",
    marginBottom: 18,
  },
  finalTitle: {
    fontFamily: "CormorantGaramond_300Light_Italic",
    fontSize: 36,
    lineHeight: 44,
    color: "#FDF6F4",
    textAlign: "center",
    maxWidth: 560,
    marginBottom: 14,
  },
  finalBody: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    lineHeight: 24,
    color: "#E8D5DE",
    textAlign: "center",
    maxWidth: 480,
    marginBottom: 28,
  },
  footerNote: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    lineHeight: 17,
    color: "#B09AA5",
    textAlign: "center",
    maxWidth: 560,
    alignSelf: "center",
    marginTop: 22,
  },
});
