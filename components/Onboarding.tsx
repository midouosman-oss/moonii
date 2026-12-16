
import { BASE_THEME } from "@/lib/phaseTheme";
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Animated,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { LANGUAGES, isRTL } from "@/lib/i18n";
import { formatDateInput, parseDateInput, validateDateInput } from "@/lib/dateValidation";
import { onboardingText as ot } from "@/lib/onboardingI18n";
import { completionLabel } from "@/lib/mooniiCompletionLabels";

const ACCENT = BASE_THEME.accent;
// Filled buttons use the accessible ink shade (white text >= 4.5:1, D7).
const BUTTON = BASE_THEME.ink;
const BG = BASE_THEME.bg;
const CARD = BASE_THEME.card;
const DARK = BASE_THEME.dark;
const MUTED = BASE_THEME.muted;
const BORDER = BASE_THEME.soft;

const STORAGE_KEY_PREFIX = "moonii:onboarding:";
const PENDING_KEY_PREFIX = "moonii:pending-onboarding:";

function storageKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`;
}

function pendingKey(userId: string): string {
  return `${PENDING_KEY_PREFIX}${userId}`;
}

const HELP_OPTIONS = [
  "Managing symptoms e.g. cramps",
  "Understanding my cycle better",
  "Emotional / mood support",
  "Building better habits",
  "Tracking",
];

const DIETARY_OPTIONS = [
  "No restrictions",
  "Vegetarian",
  "Vegan",
  "Gluten free",
  "Pescatarian",
  "Halal",
  "Kosher",
  "Dairy free",
];

// Adult-only, non-overlapping ranges (B7). Under-18 users need a separate
// product, privacy and compliance decision before they can be offered.
const AGE_RANGES = ["18–24", "25–34", "35–44", "45–54", "55+"];

type Condition = "endometriosis" | "pcos" | "none";
type Severity = "low" | "medium" | "severe";

interface OnboardingData {
  lastPeriodStart: string | null;
  helpNeeds: string[];
  conditions: Condition[];
  severity: Partial<Record<Condition, Severity>>;
  dietary: string[];
  ageRange: string | null;
  region: string | null;
  notificationsEnabled: boolean;
  signUpMethod: "google" | "apple" | "email" | null;
  email?: string;
}

const initialData: OnboardingData = {
  lastPeriodStart: null,
  helpNeeds: [],
  conditions: [],
  severity: {},
  dietary: [],
  ageRange: null,
  region: null,
  notificationsEnabled: false,
  signUpMethod: null,
};

function toggleInArray<T>(arr: T[], value: T): T[] {
  return arr.includes(value)
    ? arr.filter((v) => v !== value)
    : [...arr, value];
}

function detectSignUpMethod(user: any): "google" | "apple" | "email" {
  const identities = user.identities || [];
  if (identities.some((id: any) => id.provider === "google")) return "google";
  if (identities.some((id: any) => id.provider === "apple")) return "apple";
  return "email";
}

function triggerHaptic() {
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <View style={styles.progressTrack}>
      <View
        style={[
          styles.progressFill,
          { width: `${((step + 1) / total) * 100}%` },
        ]}
      />
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
  rtl = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  rtl?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={() => {
        triggerHaptic();
        onPress();
      }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected, rtl ? { textAlign: "right", writingDirection: "rtl" } : null]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function StepShell({
  title,
  subtitle,
  children,
  rtl = false,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  rtl?: boolean;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.stepTitle, rtl ? { textAlign: "right", writingDirection: "rtl" } : null]}>{title}</Text>
      {subtitle ? <Text style={[styles.stepSubtitle, rtl ? { textAlign: "right", writingDirection: "rtl" } : null]}>{subtitle}</Text> : null}
      <View style={{ marginTop: 24 }}>{children}</View>
    </View>
  );
}

export default function Onboarding({
  onComplete,
  language = "en",
  onLanguageChange,
  accountId,
}: {
  onComplete?: (data: OnboardingData) => void | Promise<void>;
  language?: string;
  onLanguageChange?: (language: string) => void;
  accountId?: string | null;
}) {
  const [languageModal, setLanguageModal] = useState(false);
  const t = (key: string) => ot(language, key);
  const rtl = isRTL(language);
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardingData>(initialData);
  const [dateInput, setDateInput] = useState("");
  const [draftReady,setDraftReady]=useState(false);
  const draftFinished=useRef(false);
  const draftQueue=useRef<Promise<void>>(Promise.resolve());
  const draftKey = accountId ? `moonii:onboarding-draft:${accountId}` : !isSupabaseConfigured ? "moonii:onboarding-draft:local" : null;
  const [dateError, setDateError] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusType, setStatusType] = useState<
    "error" | "info" | "success"
  >("info");
  const [accountEmail, setAccountEmail] = useState("");

  const fade = useRef(new Animated.Value(1)).current;

  const steps = [
    "period",
    "help",
    "conditions",
    "dietary",
    "age",
    "location",
    "notifications",
  ] as const;

  const total = steps.length;
  const current = steps[step];

  useEffect(()=>{
    let active=true;
    draftFinished.current=false;
    setDraftReady(false);
    if(!draftKey){setDraftReady(true);return;}
    void AsyncStorage.getItem(draftKey).then(raw=>{
      if(!active||!raw)return;
      const draft=JSON.parse(raw) as {step?:number;data?:Partial<OnboardingData>;dateInput?:string};
      if(!draft.data || typeof draft.data!=="object")return;
      setData(prev=>({...prev,...draft.data}));
      if(typeof draft.dateInput==="string")setDateInput(formatDateInput(draft.dateInput));
      if(Number.isInteger(draft.step))setStep(Math.max(0,Math.min(6,draft.step!)));
    }).catch(()=>{}).finally(()=>{if(active)setDraftReady(true);});
    return ()=>{active=false;};
  },[draftKey]);
  useEffect(()=>{
    if(!draftReady||!draftKey||draftFinished.current)return;
    // Store only questionnaire answers, never auth inputs or credentials.
    const {email,signUpMethod,...answers}=data;
    const snapshot=JSON.stringify({step,data:answers,dateInput});
    draftQueue.current=draftQueue.current.catch(()=>{}).then(()=>AsyncStorage.setItem(draftKey,snapshot)).catch(()=>{});
  },[draftKey,draftReady,step,data,dateInput]);

  // The user is authenticated before this questionnaire is mounted.
  // Do not restore a pending pre-authentication form or jump to its last step.
  // Pending key cleanup is handled in the auth effect below once userId is known.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    const sb = supabase;
    async function init() {
      const { data: authData } = await sb.auth.getUser();
      if (active && authData?.user) {
        const userId = authData.user.id;
        // Clear any stale pending onboarding for this user on mount.
        await AsyncStorage.removeItem(pendingKey(userId));
        if (!active) return;
        if (authData.user.email) {
          setAccountEmail(authData.user.email);
          const method = detectSignUpMethod(authData.user);
          setData((prev) => ({
            ...prev,
            email: authData.user!.email ?? prev.email,
            signUpMethod: method,
          }));
        }
      }
    }
    void init();
    return () => { active = false; };
  }, []);


  function animateTo(nextStep: number) {
    Animated.sequence([
      Animated.timing(fade, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(fade, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    setStep(nextStep);
    setStatusMessage("");
  }

  async function next() {
    if (current === "period") {
      // validateDateInput distinguishes "required" from other failures so
      // the right localized error is shown; "invalid" and "future" both
      // map to dateInvalid, exactly as before.
      const validation = validateDateInput(dateInput);

      if (!validation.ok || !validation.iso) {
        setDateError(
          validation.reason === "required"
            ? t("dateRequired")
            : t("dateInvalid")
        );
        return;
      }

      setDateError("");
      update("lastPeriodStart", validation.iso);
    }

    if (step < total - 1) {
      animateTo(step + 1);
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    setStatusType("info");
    setStatusMessage(t("connecting"));
    try {
      await finish(data);
      draftFinished.current=true;
      if(draftKey){await draftQueue.current.catch(()=>{});await AsyncStorage.removeItem(draftKey).catch(()=>{});}
      setStatusType("success");
      setStatusMessage(t("profileSaved"));
    } catch (error: any) {
      setStatusType("error");
      setStatusMessage(error?.message || t("genericError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  function back() {
    if (step > 0) animateTo(step - 1);
  }

  function update<K extends keyof OnboardingData>(
    key: K,
    value: OnboardingData[K]
  ) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  async function submitToBackend(
    finalData: OnboardingData,
    userId: string
  ) {
    if (!supabase) throw new Error(t("genericError"));
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;

    if (!authData.user || authData.user.id !== userId) {
      throw new Error(t("sessionInvalid"));
    }

    const { data: savedData, error } = await supabase
      .from("user_onboarding")
      .upsert(
        {
          user_id: userId,
          responses: { ...finalData, language },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      )
      .select("user_id")
      .single();

    if (error) throw error;

    if (!savedData?.user_id) {
      throw new Error(t("saveFailed"));
    }

  }

  async function finish(finalData: OnboardingData) {
    if (!supabase) {
      // Local-only mode: no Supabase configured, complete onboarding locally
      await onComplete?.(finalData);
      return;
    }
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;

    if (!authData.user) {
      throw new Error(t("signinRequired"));
    }

    const userId = authData.user.id;

    await AsyncStorage.setItem(storageKey(userId), JSON.stringify(finalData));
    await AsyncStorage.setItem(pendingKey(userId), JSON.stringify(finalData));

    await submitToBackend(finalData, userId);

    // Re-validate the session immediately before handing off: an account
    // switch between the remote save and onComplete must not save A's
    // answers under B.
    const { data: rechecked, error: recheckError } =
      await supabase.auth.getUser();
    if (recheckError) throw recheckError;
    if (!rechecked.user || rechecked.user.id !== userId) {
      throw new Error(t("sessionInvalid"));
    }

    await onComplete?.(finalData);
    await AsyncStorage.removeItem(pendingKey(userId));
  }
 

  if(!draftReady)return <View style={styles.screen}/>;
  return (
    <View style={[styles.screen, null]}>
      <View style={styles.header}>
        {step > 0 ? (
          <TouchableOpacity testID="onboarding-back" accessibilityRole="button" onPress={back} hitSlop={12}>
            <Feather name="arrow-left" size={20} color={DARK} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 20 }} />
        )}

        <TouchableOpacity onPress={() => setLanguageModal(true)} style={styles.languageButton}>
          <Text style={styles.languageButtonText}>{language.toUpperCase()}</Text>
        </TouchableOpacity>

        <ProgressBar step={step} total={total} />

        <Text style={styles.stepCount}>
          {step + 1}/{total}
        </Text>
      </View>

      <Animated.View
        style={{
          flex: 1,
          opacity: fade,
          paddingHorizontal: 24,
        }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {current === "period" && (
            <StepShell
              rtl={rtl}
              title={t("periodTitle")}
              subtitle={t("periodSubtitle")}
            >
              <TextInput
                value={dateInput}
                onChangeText={(value) => {
                  const formatted = formatDateInput(value);
                  setDateInput(formatted);
                  setDateError("");

                  const isoDate = parseDateInput(formatted);
                  update("lastPeriodStart", isoDate);
                }}
                placeholder="DD/MM/YYYY"
                placeholderTextColor={MUTED}
                style={[
                  styles.input,
                  dateError ? styles.inputError : undefined,
                  rtl ? { writingDirection: "ltr", textAlign: "left" } : null,
                ]}
                keyboardType="default"
                inputMode="numeric"
                autoComplete="off"
                autoCorrect={false}
                spellCheck={false}
                maxLength={10}
              />

              <Text style={[styles.hint, dateError ? styles.dateError : null]}>
                {dateError || t("dateExample")}
              </Text>
            </StepShell>
          )}

          {current === "help" && (
            <StepShell
              rtl={rtl}
              title={t("helpTitle")}
              subtitle={t("selectAll")}
            >
              <View style={styles.chipWrap}>
                {HELP_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={t(({
                      "Managing symptoms e.g. cramps": "helpSymptoms",
                      "Understanding my cycle better": "helpCycle",
                      "Emotional / mood support": "helpMood",
                      "Building better habits": "helpHabits",
                      Tracking: "helpTracking",
                    } as Record<string, string>)[opt])}
                    selected={data.helpNeeds.includes(opt)}
                    onPress={() =>
                      update("helpNeeds", toggleInArray(data.helpNeeds, opt))
                    }
                  />
                ))}
              </View>
            </StepShell>
          )}

          {current === "conditions" && (
            <StepShell rtl={rtl} title={t("conditionsTitle")}>
              {(["endometriosis", "pcos", "none"] as Condition[]).map(
                (cond) => {
                  const isSelected = data.conditions.includes(cond);

                  const label =
                    cond === "endometriosis"
                      ? t("endometriosis")
                      : cond === "pcos"
                      ? t("pcos")
                      : t("none");

                  return (
                    <View key={cond} style={{ marginBottom: 14 }}>
                      <TouchableOpacity
                        onPress={() => {
                          triggerHaptic();

                          if (cond === "none") {
                            update(
                              "conditions",
                              isSelected ? [] : ["none"]
                            );
                          } else {
                            const withoutNone = data.conditions.filter(
                              (c) => c !== "none"
                            );

                            update(
                              "conditions",
                              toggleInArray(withoutNone, cond)
                            );
                          }
                        }}
                        style={[
                          styles.rowOption,
                          isSelected && styles.rowOptionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.rowOptionText,
                            isSelected && styles.chipTextSelected,
                          ]}
                        >
                          {label}
                        </Text>

                        <Feather
                          name={isSelected ? "check-circle" : "circle"}
                          size={18}
                          color={isSelected ? ACCENT : MUTED}
                        />
                      </TouchableOpacity>

                      {isSelected && cond !== "none" && (
                        <View style={styles.chipWrap}>
                          {(["low", "medium", "severe"] as Severity[]).map(
                            (sev) => (
                              <Chip
                                key={sev}
                                rtl={rtl}
                                label={t(sev)}
                                selected={data.severity[cond] === sev}
                                onPress={() =>
                                  update("severity", {
                                    ...data.severity,
                                    [cond]: sev,
                                  })
                                }
                              />
                            )
                          )}
                        </View>
                      )}
                    </View>
                  );
                }
              )}
            </StepShell>
          )}

          {current === "dietary" && (
            <StepShell
              rtl={rtl}
              title={t("dietaryTitle")}
              subtitle={t("selectAll")}
            >
              <View style={styles.chipWrap}>
                {DIETARY_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={t(({
                      "No restrictions": "dietNone", Vegetarian: "dietVegetarian", Vegan: "dietVegan",
                      "Gluten free": "dietGluten", Pescatarian: "dietPescatarian", Halal: "dietHalal",
                      Kosher: "dietKosher", "Dairy free": "dietDairy",
                    } as Record<string, string>)[opt])}
                    selected={data.dietary.includes(opt)}
                    onPress={() =>
                      update("dietary", toggleInArray(data.dietary, opt))
                    }
                  />
                ))}
              </View>
            </StepShell>
          )}

          {current === "age" && (
            <StepShell rtl={rtl} title={t("ageTitle")}>
              <View style={styles.chipWrap}>
                {AGE_RANGES.map((range) => (
                  <Chip
                    key={range}
                    rtl={rtl}
                    label={range}
                    selected={data.ageRange === range}
                    onPress={() => update("ageRange", range)}
                  />
                ))}
              </View>
            </StepShell>
          )}

          {current === "location" && (
            <StepShell
              rtl={rtl}
              title={t("locationTitle")}
              subtitle={t("locationSubtitle")}
            >
              <TextInput
                value={data.region ?? ""}
                onChangeText={(t) => update("region", t)}
                placeholder={t("locationPlaceholder")}
                placeholderTextColor={MUTED}
                style={[styles.input, rtl ? { textAlign: "right", writingDirection: "rtl" } : null]}
              />
            </StepShell>
          )}

          {current === "notifications" && (
            <StepShell
              rtl={rtl}
              title={t("notificationsTitle")}
              subtitle={completionLabel(language,"reminderBody")}
            >
              <TouchableOpacity
                onPress={() => update("notificationsEnabled", true)}
                style={[
                  styles.rowOption,
                  data.notificationsEnabled && styles.rowOptionSelected,
                  { marginBottom: 12 },
                ]}
              >
                <Text style={[styles.rowOptionText, data.notificationsEnabled && styles.chipTextSelected, rtl ? { textAlign: "right", writingDirection: "rtl" } : null]}>{t("yesReminder")}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => update("notificationsEnabled", false)}
                style={[
                  styles.rowOption,
                  !data.notificationsEnabled && styles.rowOptionSelected,
                ]}
              >
                <Text style={[styles.rowOptionText, !data.notificationsEnabled && styles.chipTextSelected, rtl ? { textAlign: "right", writingDirection: "rtl" } : null]}>{t("notNow")}</Text>
              </TouchableOpacity>

              {accountEmail ? (
                <Text style={[styles.hint, { marginTop: 12 }]}>
                  {t("signedInAs").replace("{email}", accountEmail)}
                </Text>
              ) : null}

            </StepShell>
          )}


        </ScrollView>
      </Animated.View>

      <Modal visible={languageModal} transparent animationType="fade" onRequestClose={() => setLanguageModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.languageModal, null]}>
            <Text style={styles.stepTitle}>{t("language")}</Text>
            <ScrollView style={{ maxHeight: 420 }}>
              {LANGUAGES.map((item) => (
                <TouchableOpacity key={item.code} style={styles.languageOption} onPress={() => { onLanguageChange?.(item.code); setLanguageModal(false); }}>
                  <Text style={[styles.languageOptionText, rtl ? { textAlign: "right", writingDirection: "rtl" } : null]}>{item.label}</Text>
                  {language === item.code ? <Feather name="check" size={17} color={ACCENT} /> : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity onPress={() => setLanguageModal(false)} style={[styles.primaryButton, { marginTop: 12 }]}><Text style={styles.primaryButtonText}>{t("continue")}</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.footer}>
        {statusMessage ? (
          <Text style={[
            styles.statusMessage,
            statusType === "error" && styles.statusError,
            statusType === "success" && styles.statusSuccess,
          ]}>{statusMessage}</Text>
        ) : null}
        <TouchableOpacity style={[styles.primaryButton, isSubmitting && { opacity: 0.6 }]} onPress={next} disabled={isSubmitting}>
          <Text style={styles.primaryButtonText}>{isSubmitting ? t("creating") : step === total - 1 ? t("finish") : t("continue")}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BG,
    paddingTop: 60,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 20,
    gap: 12,
  },
  languageButton: { minWidth: 34, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 12, backgroundColor: CARD, alignItems: "center" },
  languageButtonText: { fontSize: 10, color: MUTED, fontWeight: "700" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(26,14,20,0.35)", justifyContent: "center", padding: 24 },
  languageModal: { backgroundColor: BG, borderRadius: 22, padding: 20 },
  languageOption: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: BORDER },
  languageOptionText: { fontSize: 14, color: DARK },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: BORDER,
    overflow: "hidden",
  },
  progressFill: {
    height: 4,
    backgroundColor: ACCENT,
    borderRadius: 2,
  },
  stepCount: {
    fontSize: 11,
    color: MUTED,
    minWidth: 28,
    textAlign: "right",
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: "600",
    color: DARK,
    marginTop: 8,
  },
  stepSubtitle: {
    fontSize: 13,
    color: MUTED,
    marginTop: 6,
    lineHeight: 19,
  },
  hint: {
    fontSize: 11,
    color: MUTED,
    marginTop: 10,
    fontStyle: "italic",
  },
  dateError: {
    color: "#b42318",
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 15,
    borderRadius: 50,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },
  chipSelected: {
    backgroundColor: ACCENT + "18",
    borderColor: ACCENT,
  },
  chipText: {
    fontSize: 13,
    color: MUTED,
  },
  chipTextSelected: {
    color: DARK,
    fontWeight: "500",
  },
  rowOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowOptionSelected: {
    borderColor: ACCENT,
    backgroundColor: ACCENT + "10",
  },
  rowOptionText: {
    fontSize: 14,
    color: DARK,
  },
  input: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 14,
    color: DARK,
  },
  inputError: {
    borderColor: "#b42318",
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    paddingLeft: 16,
    paddingRight: 14,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 14,
    color: DARK,
  },
  passwordToggle: {
    padding: 4,
    marginLeft: 8,
  },
  statusMessage: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
    textAlign: "center",
    color: MUTED,
  },
  statusError: {
    color: "#b42318",
  },
  statusSuccess: {
    color: "#287a45",
  },
  primaryButton: {
    backgroundColor: BUTTON,
    borderRadius: 50,
    paddingVertical: 16,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    paddingTop: 8,
  },
});
