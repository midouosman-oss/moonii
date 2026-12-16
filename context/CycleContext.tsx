
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { localDateKey, civilDay, cycleDayForDate, phaseForCycleDay } from "@/lib/cycleCalendar";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  type LogMap,
  MAX_AUTO_RETRIES,
  mergeLogs,
  sanitizeConflicts,
  sanitizeLogs,
  stampLog,
  tombstone,
  visibleLogs,
} from "@/lib/logSync";

export type Phase = "menstrual" | "follicular" | "ovulatory" | "luteal";

export interface CycleSettings {
  name: string;
  region: string;
  language: string;
  country: string;
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: string | null;
  notificationsEnabled?: boolean;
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
  /** All of this user's Moonii data as a plain object, for download (B8). */
  exportData: () => Record<string, unknown>;
  /** Permanently delete the account (server) and this device's copy (B8). */
  deleteAccount: () => Promise<void>;
}

const SETTINGS_KEY_PREFIX = "moonii:settings:";
const LOGS_KEY_PREFIX = "moonii:logs:";

// Local-only mode (Supabase not configured) has no account, so its settings
// and logs live under one stable anonymous key. It is deliberately distinct
// from every account-scoped key: it is never read for a signed-in account,
// never merged into one, and signing in leaves it alone on this device.
const LOCAL_SETTINGS_KEY = "moonii:settings:local";
const LOCAL_LOGS_KEY = "moonii:logs:local";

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
  notificationsEnabled: false,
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
      date.getTime() <= new Date().setHours(23,59,59,999) &&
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
    notificationsEnabled: data?.notificationsEnabled === true,
  };
}

function computePhase(day:number,length:number,period:number):Phase { return phaseForCycleDay(day,length,period); }
function computeCycleDay(lastPeriodStart:string|null,cycleLength:number,today:string):number {
  const anchor=civilDay(lastPeriodStart), now=civilDay(today);
  if(anchor===null||now===null||anchor>now)return 1;
  return cycleDayForDate(today,lastPeriodStart,cycleLength)??1;
}
let remoteSyncQueue: Promise<void> = Promise.resolve();

function syncRemoteState(
  expectedUserId: string,
  patch: Record<string, unknown>
): Promise<void> {
  const sync = async () => {
    if (!isSupabaseConfigured || !supabase) return;

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;

    // Never write a queued patch to whichever account happens to be signed in now.
    const activeUserId = authData.user?.id;
    if (!activeUserId || activeUserId !== expectedUserId) {
      throw new Error("Moonii: active account changed before remote sync completed.");
    }

    const { data: profile, error: readError } = await supabase
      .from("user_onboarding")
      .select("responses")
      .eq("user_id", expectedUserId)
      .maybeSingle();
    if (readError) throw readError;

    const existing =
      profile?.responses && typeof profile.responses === "object"
        ? (profile.responses as Record<string, unknown>)
        : {};

    const { error: writeError } = await supabase.from("user_onboarding").upsert(
      {
        user_id: expectedUserId,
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

// Read the server copy, merge it with this device's logs date by date and
// write back only when something changed. Runs on the same queue as settings
// sync so the two never interleave their read-modify-write cycles.
function syncLogsRemote(expectedUserId: string, localLogs: LogMap): Promise<LogMap> {
  let result: LogMap = localLogs;
  const sync = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (authData.user?.id !== expectedUserId) {
      throw new Error("Moonii: active account changed before log sync completed.");
    }
    const { data: profile, error: readError } = await supabase
      .from("user_onboarding")
      .select("responses")
      .eq("user_id", expectedUserId)
      .maybeSingle();
    if (readError) throw readError;
    const existing =
      profile?.responses && typeof profile.responses === "object"
        ? (profile.responses as Record<string, unknown>)
        : {};
    const remoteLogs = sanitizeLogs(existing.dailyLogs);
    const remoteConflicts = sanitizeConflicts(existing.dailyLogConflicts);
    const { merged, conflicts } = mergeLogs(localLogs, remoteLogs, remoteConflicts);
    result = merged;
    const unchanged =
      JSON.stringify(merged) === JSON.stringify(remoteLogs) &&
      JSON.stringify(conflicts) === JSON.stringify(remoteConflicts);
    if (unchanged) return;
    const { error: writeError } = await supabase.from("user_onboarding").upsert(
      {
        user_id: expectedUserId,
        responses: { ...existing, dailyLogs: merged, dailyLogConflicts: conflicts },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (writeError) throw writeError;
  };
  const run = remoteSyncQueue.then(sync, sync);
  remoteSyncQueue = run.catch(() => {});
  return run.then(() => result);
}

function pendingKey(userId: string): string {
  return `moonii:sync-pending:${userId}`;
}

function settingsPendingKey(userId: string): string {
  return `moonii:sync-pending-settings:${userId}`;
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
  const [logs, setLogs] = useState<LogMap>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  // Mirrors of settings/logs kept in sync with state. Mutations read these
  // (and currentUserIdRef) instead of render-time closures, so a stale
  // callback captured before an account switch can never write one
  // account's data under another account's key or base a write on
  // superseded settings/logs.
  const settingsRef = useRef<CycleSettings>(DEFAULT_SETTINGS);
  const logsRef = useRef<LogMap>({});
  const autoRetriesRef = useRef(0);

  // Upload this device's logs (merged with the server copy) and adopt the
  // merged result locally. Never throws: on failure the account is flagged as
  // pending and retried on the next launch, sign-in restore, reconnection or
  // save. Automatic retries are capped per session to avoid loops.
  const pushLogsRef = useRef<(userId: string, automatic: boolean) => Promise<boolean>>(
    async () => false
  );
  pushLogsRef.current = async (userId: string, automatic: boolean) => {
    if (!isSupabaseConfigured || !supabase) return true;
    if (automatic) {
      if (autoRetriesRef.current >= MAX_AUTO_RETRIES) return false;
      autoRetriesRef.current += 1;
    }
    try {
      const merged = await syncLogsRemote(userId, logsRef.current);
      if (currentUserIdRef.current !== userId) return false;
      // Edits made while the upload was in flight are merged on top.
      const next = mergeLogs(logsRef.current, merged).merged;
      logsRef.current = next;
      setLogs(next);
      await AsyncStorage.setItem(logsKey(userId), JSON.stringify(next));
      await AsyncStorage.removeItem(pendingKey(userId));
      autoRetriesRef.current = 0;
      return true;
    } catch (error) {
      await AsyncStorage.setItem(pendingKey(userId), "1").catch(() => {});
      console.warn("Moonii: daily log sync deferred; will retry", error instanceof Error ? error.message : "");
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;
    let loadRequest = 0;

    const isCurrentLoad = (request: number, userId: string | null) =>
      mounted &&
      request === loadRequest &&
      currentUserIdRef.current === userId;

    // Keep the refs authoritative alongside state for every load path.
    const applySettings = (next: CycleSettings) => {
      settingsRef.current = next;
      setSettings(next);
      setHasOnboarded(!!next.lastPeriodStart);
    };
    const applyLogs = (next: LogMap) => {
      logsRef.current = next;
      setLogs(next);
    };

    async function loadData(userId: string | null) {
      const request = ++loadRequest;
      setReady(false);

      if (!userId) {
        // Local-only mode (Supabase not configured) has no account, but the
        // questionnaire and logs must still survive a reload — previously
        // this branch always reset to defaults, so completing onboarding
        // and then refreshing the page dropped the user back at step 1/7
        // and saved logs vanished. Signed-out with Supabase configured
        // keeps the old behaviour (defaults, no anonymous data in memory).
        if (!isSupabaseConfigured) {
          try {
            const [rawSettings, rawLogs] = await Promise.all([
              AsyncStorage.getItem(LOCAL_SETTINGS_KEY),
              AsyncStorage.getItem(LOCAL_LOGS_KEY),
            ]);
            if (!isCurrentLoad(request, userId)) return;
            if (rawSettings) {
              applySettings(normalizeSettings(JSON.parse(rawSettings)));
            } else {
              applySettings(DEFAULT_SETTINGS);
            }
            if (rawLogs) {
              const parsedLogs = JSON.parse(rawLogs);
              if (
                parsedLogs &&
                typeof parsedLogs === "object" &&
                !Array.isArray(parsedLogs)
              ) {
                applyLogs(parsedLogs);
              } else {
                applyLogs({});
              }
            } else {
              applyLogs({});
            }
          } catch (error) {
            if (isCurrentLoad(request, userId)) {
              console.warn("Failed to load moonii data from storage", error instanceof Error ? error.message : "");
            }
            applySettings(DEFAULT_SETTINGS);
            applyLogs({});
          }
        } else {
          applySettings(DEFAULT_SETTINGS);
          applyLogs({});
        }
        if (isCurrentLoad(request, userId)) setReady(true);
        return;
      }

      try {
        const [rawSettings, rawLogs] = await Promise.all([
          AsyncStorage.getItem(settingsKey(userId)),
          AsyncStorage.getItem(logsKey(userId)),
        ]);

        if (!isCurrentLoad(request, userId)) return;

        if (rawSettings) {
          const parsed = JSON.parse(rawSettings);
          const normalized = normalizeSettings(parsed);

          applySettings(normalized);

          if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
            await AsyncStorage.setItem(
              settingsKey(userId),
              JSON.stringify(normalized)
            );
            if (!isCurrentLoad(request, userId)) return;
          }
        } else {
          applySettings(DEFAULT_SETTINGS);
        }

        if (rawLogs) {
          const parsedLogs = JSON.parse(rawLogs);
          if (
            parsedLogs &&
            typeof parsedLogs === "object" &&
            !Array.isArray(parsedLogs)
          ) {
            applyLogs(sanitizeLogs(parsedLogs));
          } else {
            applyLogs({});
          }
        } else {
          applyLogs({});
        }

        // Read this account's remote profile on every load: settings are
        // restored when the local cache is absent, and daily logs are always
        // merged date by date so another device's entries are never hidden or
        // overwritten. Guard every async boundary against account switches.
        if (isSupabaseConfigured && supabase) {
          const { data: authData, error: authError } = await supabase.auth.getUser();
          if (authError) throw authError;
          if (!isCurrentLoad(request, userId)) return;

          if (authData.user?.id !== userId) {
            throw new Error("Moonii: session changed while loading account data.");
          }

          const { data: remoteProfile, error: profileError } = await supabase
            .from("user_onboarding")
            .select("responses")
            .eq("user_id", userId)
            .maybeSingle();

          if (profileError) throw profileError;
          if (!isCurrentLoad(request, userId)) return;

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
            applySettings(restored);
            await AsyncStorage.setItem(
              settingsKey(userId),
              JSON.stringify(restored)
            );
            if (!isCurrentLoad(request, userId)) return;
          }

          const remoteLogs = sanitizeLogs(responses?.dailyLogs);
          const { merged } = mergeLogs(logsRef.current, remoteLogs);
          applyLogs(merged);
          await AsyncStorage.setItem(logsKey(userId), JSON.stringify(merged));
          if (!isCurrentLoad(request, userId)) return;

          if (await AsyncStorage.getItem(settingsPendingKey(userId))) {
            void syncRemoteState(userId, { cycleSettings: settingsRef.current })
              .then(() => AsyncStorage.removeItem(settingsPendingKey(userId)))
              .catch(() => {});
          }

          const pending = await AsyncStorage.getItem(pendingKey(userId));
          if (pending || JSON.stringify(merged) !== JSON.stringify(remoteLogs)) {
            void pushLogsRef.current(userId, true);
          }
        }
      } catch (error) {
        if (isCurrentLoad(request, userId)) {
          console.warn("Failed to load moonii data from storage", error instanceof Error ? error.message : "");
          // Offline at launch: a queued upload is retried on reconnection.
        }
      } finally {
        if (isCurrentLoad(request, userId)) setReady(true);
      }
    }

    function handleAuthChange(
      _event: string,
      session: { user?: { id: string } | null } | null
    ) {
      const newUserId = session?.user?.id ?? null;
      if (newUserId === currentUserIdRef.current) {
        if (!newUserId && mounted) setReady(true);
        return;
      }

      // Change identity before starting async work. Older loads and queued syncs
      // can no longer write into or render as the newly active account.
      currentUserIdRef.current = newUserId;
      setCurrentUserId(newUserId);
      applySettings(DEFAULT_SETTINGS);
      applyLogs({});
      void loadData(newUserId);
    }

    let authSubscription: { unsubscribe: () => void } | null = null;

    async function initialize() {
      if (isSupabaseConfigured && supabase) {
        // Subscribe before reading the initial session to avoid missing an auth event.
        const { data: authData } = await supabase.auth.onAuthStateChange(
          handleAuthChange
        );
        authSubscription = authData?.subscription ?? null;

        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();
        if (sessionError) throw sessionError;

        const initialUserId = sessionData.session?.user?.id ?? null;
        if (initialUserId !== currentUserIdRef.current) {
          handleAuthChange("INITIAL_SESSION", sessionData.session);
        } else if (!initialUserId) {
          void loadData(null);
        }
      } else {
        currentUserIdRef.current = null;
        setCurrentUserId(null);
        void loadData(null);
      }
    }

    void initialize().catch((error) => {
      console.warn("Moonii: failed to initialize account session", error instanceof Error ? error.message : "");
      if (mounted) setReady(true);
    });

    return () => {
      mounted = false;
      loadRequest += 1;
      authSubscription?.unsubscribe();
    };
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<CycleSettings>) => {
      // Identity and base state come from refs, not render-time closures:
      // a callback captured before an account switch must never write to
      // the previous account's key or clobber newer settings.
      const userId = currentUserIdRef.current;
      if (!userId && isSupabaseConfigured) {
        // Supabase is configured, so a null identity means signed out, not
        // local-only mode: never apply settings to in-memory state while
        // signed out (a sign-out racing this call must not leave another
        // account's settings in memory). Local-only state updates are only
        // for the unconfigured build, where there is no account at all.
        throw new Error("No authenticated user.");
      }
      const next = normalizeSettings({
        ...settingsRef.current,
        ...partial,
      });

      settingsRef.current = next;
      setSettings(next);
      setHasOnboarded(!!next.lastPeriodStart);

      if (!userId) {
        // Local-only mode: no account, so persist under the anonymous key
        // — otherwise a reload forgets the answers. Never written to a
        // signed-in account's key and never synced remotely.
        await AsyncStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(next));
        return;
      }

      await AsyncStorage.setItem(settingsKey(userId), JSON.stringify(next));
      // Re-check identity after the async boundary: a sign-out (or
      // account switch) during the write must not sync this account's
      // settings to the remote record of a session that no longer exists.
      if (currentUserIdRef.current !== userId) return;
      try {
        await syncRemoteState(userId, { cycleSettings: next });
        await AsyncStorage.removeItem(settingsPendingKey(userId));
      } catch (error) {
        // Saved on this device; queue the upload for the next launch.
        await AsyncStorage.setItem(settingsPendingKey(userId), "1").catch(() => {});
        console.warn("Moonii: could not sync cycle settings to Supabase", error instanceof Error ? error.message : "");
        throw error;
      }
    },
    []
  );

  const completeOnboarding = useCallback(
    async (partial: Partial<CycleSettings>) => {
      const userId = currentUserIdRef.current;
      if (!userId && isSupabaseConfigured) {
        // Supabase is configured, so a null identity means signed out, not
        // local-only mode: never apply restored answers to in-memory state
        // while signed out. This closes the ?restore=1 race where a
        // sign-out between the session re-check and this call left the
        // previous account's restored settings in memory. Local-only
        // completion is only for the unconfigured build.
        throw new Error("No authenticated user.");
      }
      const next = normalizeSettings({
        ...settingsRef.current,
        ...partial,
      });

      settingsRef.current = next;
      setSettings(next);
      setHasOnboarded(!!next.lastPeriodStart);

      if (!userId) {
        // Local-only mode: persist under the anonymous key so completing
        // onboarding survives a reload. See updateSettings above.
        await AsyncStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(next));
        return;
      }

      await AsyncStorage.setItem(settingsKey(userId), JSON.stringify(next));
      // Re-check identity after the async boundary: a sign-out (or
      // account switch) during the write must not sync this account's
      // settings to the remote record of a session that no longer exists.
      if (currentUserIdRef.current !== userId) return;
      try {
        await syncRemoteState(userId, { cycleSettings: next });
        await AsyncStorage.removeItem(settingsPendingKey(userId));
      } catch (error) {
        // Saved on this device; queue the upload for the next launch.
        await AsyncStorage.setItem(settingsPendingKey(userId), "1").catch(() => {});
        console.warn("Moonii: could not sync cycle settings to Supabase", error instanceof Error ? error.message : "");
        throw error;
      }
    },
    []
  );

  const saveLog = useCallback(
    async (dateKey: string, data: DailyLog) => {
      const userId = currentUserIdRef.current;
      // Signed out with Supabase configured: never save. Local-only mode
      // (unconfigured build) has no account and saves on this device only.
      if (!userId && isSupabaseConfigured) throw new Error("No authenticated user.");

      const currentLogs = logsRef.current;
      const previous = currentLogs[dateKey]?.deleted ? {} : currentLogs[dateKey];
      const next: LogMap = {
        ...currentLogs,
        [dateKey]: stampLog({ ...previous, ...data }),
      };

      logsRef.current = next;
      setLogs(next);

      await AsyncStorage.setItem(
        userId ? logsKey(userId) : LOCAL_LOGS_KEY,
        JSON.stringify(next)
      );
      if (!userId) return;
      // The entry is safely stored on this device. If the upload fails it is
      // queued (pending flag) and retried; it is never discarded.
      await pushLogsRef.current(userId, false);
    },
    []
  );

  const visible = useMemo(() => visibleLogs(logs) as Record<string, DailyLog>, [logs]);

  const getLog = useCallback(
    (dateKey: string) => visible[dateKey],
    [visible]
  );

  const getAllLogs = useCallback(() => visible, [visible]);

  const deleteLog = useCallback(
    async (dateKey: string) => {
      const userId = currentUserIdRef.current;
      if (!userId && isSupabaseConfigured) throw new Error("No authenticated user.");
      const currentLogs = logsRef.current;
      if (!dateKey || !currentLogs[dateKey] || currentLogs[dateKey].deleted) return;
      // Signed-in accounts keep a tombstone so the deletion reaches other
      // devices; local-only mode can simply drop the entry.
      const next: LogMap = { ...currentLogs };
      if (userId) next[dateKey] = tombstone();
      else delete next[dateKey];
      logsRef.current = next;
      setLogs(next);
      await AsyncStorage.setItem(userId ? logsKey(userId) : LOCAL_LOGS_KEY, JSON.stringify(next));
      if (userId) await pushLogsRef.current(userId, false);
    },
    []
  );

  // Retry a deferred upload when the browser comes back online.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    const onOnline = () => {
      const userId = currentUserIdRef.current;
      if (!userId) return;
      void AsyncStorage.getItem(pendingKey(userId)).then((pending) => {
        if (pending && currentUserIdRef.current === userId) void pushLogsRef.current(userId, true);
      });
      void AsyncStorage.getItem(settingsPendingKey(userId)).then((pending) => {
        if (!pending || currentUserIdRef.current !== userId) return;
        void syncRemoteState(userId, { cycleSettings: settingsRef.current })
          .then(() => AsyncStorage.removeItem(settingsPendingKey(userId)))
          .catch(() => {});
      });
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const {error}=await supabase.auth.signOut();
      if(error)throw error;
    }

    // Keep the account-scoped cache for its next sign-in; clear only memory.
    // Local-only mode has no account to return to, so signing out also
    // discards the anonymous device-local profile — otherwise Sign out
    // would be a no-op: the next reload would restore everything.
    if (!isSupabaseConfigured) {
      await AsyncStorage.multiRemove([LOCAL_SETTINGS_KEY, LOCAL_LOGS_KEY, "moonii:onboarding-draft:local"]).catch(() => {});
    }
    currentUserIdRef.current = null;
    autoRetriesRef.current = 0;
    settingsRef.current = DEFAULT_SETTINGS;
    logsRef.current = {};
    setSettings(DEFAULT_SETTINGS);
    setHasOnboarded(false);
    setLogs({});
    setCurrentUserId(null);
    setReady(true);
  }, []);

  const [calendarToday,setCalendarToday]=useState(localDateKey);
  useEffect(()=>{
    const timer=setInterval(()=>setCalendarToday(localDateKey()),30000);
    return ()=>clearInterval(timer);
  },[]);
  const cycleDay = useMemo(
    () =>
      computeCycleDay(
        settings.lastPeriodStart,
        settings.cycleLength, calendarToday
      ),
    [settings.lastPeriodStart, settings.cycleLength, calendarToday]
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

  const exportData = useCallback(() => ({
    app: "moonii",
    format: 1,
    exportedAt: new Date().toISOString(),
    account: currentUserIdRef.current ? { id: currentUserIdRef.current } : null,
    cycleSettings: settingsRef.current,
    dailyLogs: visibleLogs(logsRef.current),
  }), []);

  const deleteAccount = useCallback(async () => {
    const userId = currentUserIdRef.current;
    if (isSupabaseConfigured && supabase) {
      if (!userId) throw new Error("No authenticated user.");
      // Server first: if this fails nothing is removed anywhere.
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw error;
      await supabase.auth.signOut().catch(() => {});
    }
    const keys = userId
      ? [settingsKey(userId), logsKey(userId), pendingKey(userId), settingsPendingKey(userId), `moonii:onboarding:${userId}`, `moonii:pending-onboarding:${userId}`, `moonii:onboarding-draft:${userId}`, "moonii:tip-selection"]
      : [LOCAL_SETTINGS_KEY, LOCAL_LOGS_KEY, "moonii:onboarding-draft:local", "moonii:tip-selection"];
    await AsyncStorage.multiRemove(keys).catch(() => {});
    currentUserIdRef.current = null;
    autoRetriesRef.current = 0;
    settingsRef.current = DEFAULT_SETTINGS;
    logsRef.current = {};
    setSettings(DEFAULT_SETTINGS);
    setHasOnboarded(false);
    setLogs({});
    setCurrentUserId(null);
    setReady(true);
  }, []);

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
    exportData,
    deleteAccount,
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
