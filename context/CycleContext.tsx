
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export type Phase = "menstrual" | "follicular" | "ovulatory" | "luteal";

export interface CycleSettings {
  name: string;
  region: string;
  language: string;
  country: string;
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: string | null;
}

export interface DailyLog {
  moods?: string[];
  energy?: number;
  sleep?: string;
  movement?: string[];
  nourishment?: string[];
  symptoms?: string[];
  notes?: string;
}

interface CycleContextValue {
  ready: boolean;
  hasOnboarded: boolean;
  settings: CycleSettings;
  currentPhase: Phase;
  cycleDay: number;
  currentUserId: string | null;
  updateSettings: (partial: Partial<CycleSettings>) => Promise<void>;
  completeOnboarding: (partial: Partial<CycleSettings>) => Promise<void>;
  saveLog: (dateKey: string, data: DailyLog) => Promise<void>;
  getLog: (dateKey: string) => DailyLog | undefined;
  getAllLogs: () => Record<string, DailyLog>;
  deleteLog: (dateKey: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SETTINGS_KEY_PREFIX = "moonii:settings:";
const LOGS_KEY_PREFIX = "moonii:logs:";

function settingsKey(userId: string): string {
  return `${SETTINGS_KEY_PREFIX}${userId}`;
}

function logsKey(userId: string): string {
  return `${LOGS_KEY_PREFIX}${userId}`;
}

const DEFAULT_SETTINGS: CycleSettings = {
  name: "",
  region: "",
  language: "en",
  country: "",
  cycleLength: 28,
  periodLength: 5,
  lastPeriodStart: null,
};

function normalizeSettings(
  data: Partial<CycleSettings> | null | undefined
): CycleSettings {
  const cycleLength = Number(data?.cycleLength);
  const periodLength = Number(data?.periodLength);

  const dateMatch =
    typeof data?.lastPeriodStart === "string"
      ? data.lastPeriodStart.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      : null;
  const validDate = (() => {
    if (!dateMatch) return false;
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    const date = new Date(year, month - 1, day);
    return (
      year >= 1900 &&
      year <= 2100 &&
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  })();

  return {
    ...DEFAULT_SETTINGS,
    ...data,
    name: typeof data?.name === "string" ? data.name : "",
    region: typeof data?.region === "string" ? data.region : "",
    language: typeof data?.language === "string" ? data.language : "en",
    country: typeof data?.country === "string" ? data.country : "",
    cycleLength:
      Number.isFinite(cycleLength) && cycleLength >= 15 && cycleLength <= 60
        ? Math.round(cycleLength)
        : DEFAULT_SETTINGS.cycleLength,
    periodLength:
      Number.isFinite(periodLength) && periodLength >= 1 && periodLength <= 10
        ? Math.round(periodLength)
        : DEFAULT_SETTINGS.periodLength,
    lastPeriodStart: validDate ? data!.lastPeriodStart! : null,
  };
}

function computePhase(
  cycleDay: number,
  cycleLength: number,
  periodLength: number
): Phase {
  const safeCycleLength =
    Number.isFinite(cycleLength) && cycleLength >= 15 ? cycleLength : 28;
  const safePeriodLength =
    Number.isFinite(periodLength) && periodLength >= 1 ? periodLength : 5;
  const safeDay =
    Number.isFinite(cycleDay) && cycleDay >= 1 ? cycleDay : 1;

  const ovStart = Math.floor(safeCycleLength / 2);
  const ovLen = 3;

  if (safeDay <= safePeriodLength) return "menstrual";
  if (safeDay < ovStart) return "follicular";
  if (safeDay < ovStart + ovLen) return "ovulatory";
  return "luteal";
}

function computeCycleDay(
  lastPeriodStart: string | null,
  cycleLength: number
): number {
  const safeCycleLength =
    Number.isFinite(cycleLength) && cycleLength >= 15 && cycleLength <= 60
      ? Math.round(cycleLength)
      : 28;

  if (
    !lastPeriodStart ||
    !/^\d{4}-\d{2}-\d{2}$/.test(lastPeriodStart)
  ) {
    return 1;
  }

  const start = new Date(lastPeriodStart + "T00:00:00");

  if (Number.isNaN(start.getTime())) {
    return 1;
  }

  const now = new Date();

  const startUTC = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate()
  );

  const nowUTC = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const diffDays = Math.floor((nowUTC - startUTC) / 86400000);

  if (diffDays < 0) return 1;

  return (diffDays % safeCycleLength) + 1;
}

let remoteSyncQueue: Promise<void> = Promise.resolve();

function syncRemoteState(patch: Record<string, unknown>): Promise<void> {
  const sync = async () => {
    if (!isSupabaseConfigured || !supabase) return;

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    const userId = authData.user?.id;
    if (!userId) return;

    const { data: profile, error: readError } = await supabase
      .from("user_onboarding")
      .select("responses")
      .eq("user_id", userId)
      .maybeSingle();
    if (readError) throw readError;

    const existing =
      profile?.responses && typeof profile.responses === "object"
        ? (profile.responses as Record<string, unknown>)
        : {};

    const { error: writeError } = await supabase.from("user_onboarding").upsert(
      {
        user_id: userId,
        responses: { ...existing, ...patch },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (writeError) throw writeError;
  };

  remoteSyncQueue = remoteSyncQueue.then(sync, sync);
  return remoteSyncQueue;
}

const CycleContext = createContext<CycleContextValue | null>(null);

export function CycleProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [settings, setSettings] =
    useState<CycleSettings>(DEFAULT_SETTINGS);
  const [logs, setLogs] = useState<Record<string, DailyLog>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        const userId = currentUserId;
        if (!userId) {
          if (mounted) setReady(true);
          return;
        }

        const [rawSettings, rawLogs] = await Promise.all([
          AsyncStorage.getItem(settingsKey(userId)),
          AsyncStorage.getItem(logsKey(userId)),
        ]);

        if (!mounted) return;

        if (rawSettings) {
          const parsed = JSON.parse(rawSettings);
          const normalized = normalizeSettings(parsed);

          setSettings(normalized);
          setHasOnboarded(!!normalized.lastPeriodStart);

          if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
            await AsyncStorage.setItem(
              settingsKey(userId),
              JSON.stringify(normalized)
            );
          }
        }

        if (rawLogs) {
          const parsedLogs = JSON.parse(rawLogs);
          if (
            parsedLogs &&
            typeof parsedLogs === "object" &&
            !Array.isArray(parsedLogs)
          ) {
            setLogs(parsedLogs);
          }
        }

        // Restore the account profile when this device has no local copy.
        // Local settings remain authoritative when they already exist.
        if ((!rawSettings || !rawLogs) && isSupabaseConfigured && supabase) {
          try {
            const { data: authData, error: sessionError } =
              await supabase.auth.getSession();

            if (sessionError) throw sessionError;

            const sessionUserId = authData.session?.user?.id;
            if (sessionUserId && sessionUserId === userId) {
              const { data: remoteProfile, error: profileError } = await supabase
                .from("user_onboarding")
                .select("responses")
                .eq("user_id", sessionUserId)
                .maybeSingle();

              if (profileError) throw profileError;

              const responses = remoteProfile?.responses as
                | Record<string, unknown>
                | null;

              const remoteSettings =
                responses?.cycleSettings &&
                typeof responses.cycleSettings === "object"
                  ? (responses.cycleSettings as Partial<CycleSettings>)
                  : (responses as Partial<CycleSettings> | null);

              if (!rawSettings && remoteSettings?.lastPeriodStart) {
                const restored = normalizeSettings(remoteSettings);
                setSettings(restored);
                setHasOnboarded(!!restored.lastPeriodStart);
                await AsyncStorage.setItem(
                  settingsKey(sessionUserId),
                  JSON.stringify(restored)
                );
              }

              const remoteLogs = responses?.dailyLogs;
              if (
                !rawLogs &&
                remoteLogs &&
                typeof remoteLogs === "object" &&
                !Array.isArray(remoteLogs)
              ) {
                const restoredLogs = remoteLogs as Record<string, DailyLog>;
                setLogs(restoredLogs);
                await AsyncStorage.setItem(
                  logsKey(sessionUserId),
                  JSON.stringify(restoredLogs)
                );
              }
            }
          } catch (error) {
            console.warn("Could not restore Moonii profile from Supabase", error);
          }
        }
      } catch (error) {
        console.warn("Failed to load moonii data from storage", error);
      } finally {
        if (mounted) setReady(true);
      }
    }

    async function handleAuthChange(
      event: string,
      session: { user?: { id: string } | null } | null
    ) {
      const newUserId = session?.user?.id ?? null;

      // If the user changed, reset all in-memory state before loading new data
      if (newUserId !== currentUserId) {
        setSettings(DEFAULT_SETTINGS);
        setHasOnboarded(false);
        setLogs({});
        setCurrentUserId(newUserId);
      } else if (currentUserId === null && newUserId === null) {
        // No user before and after - just mark ready
        if (mounted) setReady(true);
        return;
      }

      if (newUserId) {
        await loadData();
      } else {
        if (mounted) setReady(true);
      }
    }

    let authSubscription: { unsubscribe: () => void } | null = null;

    (async () => {
      if (isSupabaseConfigured && supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        const initialUserId = sessionData.session?.user?.id ?? null;
        setCurrentUserId(initialUserId);

        // Listen for auth state changes (sign-in, sign-out, token refresh)
        const { data: authData } = await supabase.auth.onAuthStateChange(handleAuthChange);
        authSubscription = authData?.subscription ?? null;
      }

      await loadData();
    })();

    return () => {
      mounted = false;
      authSubscription?.unsubscribe();
    };
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<CycleSettings>) => {
      const userId = currentUserId;
      if (!userId) {
        // Local-only mode: no authenticated user, update state only
        const next = normalizeSettings({
          ...settings,
          ...partial,
        });
        setSettings(next);
        setHasOnboarded(!!next.lastPeriodStart);
        return;
      }

      const next = normalizeSettings({
        ...settings,
        ...partial,
      });

      setSettings(next);
      setHasOnboarded(!!next.lastPeriodStart);

      await AsyncStorage.setItem(settingsKey(userId), JSON.stringify(next));
      try {
        await syncRemoteState({ cycleSettings: next });
      } catch (error) {
        console.warn("Moonii: could not sync cycle settings to Supabase", error);
        throw error;
      }
    },
    [settings, currentUserId]
  );

  const completeOnboarding = useCallback(
    async (partial: Partial<CycleSettings>) => {
      const userId = currentUserId;
      if (!userId) {
        // Local-only mode: no authenticated user, update state only
        const next = normalizeSettings({
          ...settings,
          ...partial,
        });
        setSettings(next);
        setHasOnboarded(!!next.lastPeriodStart);
        return;
      }

      const next = normalizeSettings({
        ...settings,
        ...partial,
      });

      setSettings(next);
      setHasOnboarded(!!next.lastPeriodStart);

      await AsyncStorage.setItem(settingsKey(userId), JSON.stringify(next));
      try {
        await syncRemoteState({ cycleSettings: next });
      } catch (error) {
        console.warn("Moonii: could not sync cycle settings to Supabase", error);
        throw error;
      }
    },
    [settings, currentUserId]
  );

  const saveLog = useCallback(
    async (dateKey: string, data: DailyLog) => {
      const userId = currentUserId;
      if (!userId) throw new Error("No authenticated user.");

      const next = {
        ...logs,
        [dateKey]: {
          ...logs[dateKey],
          ...data,
        },
      };

      setLogs(next);

      await AsyncStorage.setItem(logsKey(userId), JSON.stringify(next));
      void syncRemoteState({ dailyLogs: next }).catch((error) => {
        console.warn("Moonii: could not sync daily logs to Supabase", error);
      });
    },
    [logs, currentUserId]
  );

  const getLog = useCallback(
    (dateKey: string) => logs[dateKey],
    [logs]
  );

  const getAllLogs = useCallback(() => logs, [logs]);

  const deleteLog = useCallback(
    async (dateKey: string) => {
      const userId = currentUserId;
      if (!userId) throw new Error("No authenticated user.");
      if (!dateKey || !(dateKey in logs)) return;
      const next = { ...logs };
      delete next[dateKey];
      setLogs(next);
      await AsyncStorage.setItem(logsKey(userId), JSON.stringify(next));
      void syncRemoteState({ dailyLogs: next }).catch((error) => {
        console.warn("Moonii: could not sync daily logs to Supabase", error);
      });
    },
    [logs, currentUserId]
  );

  const signOut = useCallback(async () => {
    const userId = currentUserId;
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    // Clear local storage for the signing-out user
    if (userId) {
      await AsyncStorage.removeItem(settingsKey(userId));
      await AsyncStorage.removeItem(logsKey(userId));
    }
    // Reset in-memory state
    setSettings(DEFAULT_SETTINGS);
    setHasOnboarded(false);
    setLogs({});
    setCurrentUserId(null);
    setReady(false);
  }, [currentUserId]);

  const cycleDay = useMemo(
    () =>
      computeCycleDay(
        settings.lastPeriodStart,
        settings.cycleLength
      ),
    [settings.lastPeriodStart, settings.cycleLength]
  );

  const currentPhase = useMemo(
    () =>
      computePhase(
        cycleDay,
        settings.cycleLength,
        settings.periodLength
      ),
    [cycleDay, settings.cycleLength, settings.periodLength]
  );

  const value: CycleContextValue = {
    ready,
    hasOnboarded,
    settings,
    currentPhase,
    cycleDay,
    currentUserId,
    updateSettings,
    completeOnboarding,
    saveLog,
    getLog,
    getAllLogs,
    deleteLog,
    signOut,
  };

  return (
    <CycleContext.Provider value={value}>
      {children}
    </CycleContext.Provider>
  );
}

export function useCycle(): CycleContextValue {
  const ctx = useContext(CycleContext);

  if (!ctx) {
    throw new Error("useCycle must be used within a CycleProvider");
  }

  return ctx;
}
