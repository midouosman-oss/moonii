// Daily tip selection with swap (F7).
//
// - One tip per pillar per day, chosen from the approved library for the
//   current phase (getPillarPool). Default = the existing daily rotation.
// - "Show another idea" moves to the next tip in the pillar's pool that has
//   not been shown today; once every tip has been seen the cycle restarts.
// - The choice is stored on the device for the current calendar day, so Home
//   and Pillars always show the same tip and it survives an app restart.
//   A new day starts fresh.
import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPillarPool, getTipsForPhase, type Pillar, type Tip } from "@/data/tipLibrary";
import type { Phase } from "@/context/CycleContext";
import { localDateKey } from "@/lib/cycleCalendar";

const STORAGE_KEY = "moonii:tip-selection";

type PillarState = { current: string; seen: string[] };
type Selection = { date: string; picks: Record<string, PillarState> };

let cache: Selection | null = null;
let loading: Promise<Selection> | null = null;
const listeners = new Set<(s: Selection) => void>();

function empty(date: string): Selection {
  return { date, picks: {} };
}

async function load(): Promise<Selection> {
  const today = localDateKey();
  if (cache && cache.date === today) return cache;
  if (!loading) {
    loading = AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        const parsed = raw ? (JSON.parse(raw) as Selection) : null;
        cache = parsed && parsed.date === today && parsed.picks && typeof parsed.picks === "object" ? parsed : empty(today);
        return cache;
      })
      .catch(() => (cache = empty(today)))
      .finally(() => { loading = null; });
  }
  return loading;
}

function publish(next: Selection) {
  cache = next;
  listeners.forEach((l) => l(next));
  void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
}

function slot(phase: Phase, pillar: Pillar) {
  return `${phase}:${pillar}`;
}

function dayIndex(): number {
  const now = new Date();
  return Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
}

/** Pure: the next tip id after `state` in `pool`, skipping ones seen today. */
export function nextTipId(poolIds: string[], state: PillarState): PillarState {
  if (poolIds.length <= 1) return state;
  const start = Math.max(0, poolIds.indexOf(state.current));
  for (let step = 1; step < poolIds.length; step++) {
    const candidate = poolIds[(start + step) % poolIds.length];
    if (!state.seen.includes(candidate)) return { current: candidate, seen: [...state.seen, candidate] };
  }
  // Every tip has been shown today: start a new round from the next one.
  const candidate = poolIds[(start + 1) % poolIds.length];
  return { current: candidate, seen: [candidate] };
}

export function useTipSelection(phase: Phase, region?: string, preferred?: Partial<Record<Pillar, string>>) {
  const [selection, setSelection] = useState<Selection | null>(cache && cache.date === localDateKey() ? cache : null);

  useEffect(() => {
    let alive = true;
    const listener = (s: Selection) => { if (alive) setSelection(s); };
    listeners.add(listener);
    void load().then((s) => { if (alive) setSelection(s); });
    return () => { alive = false; listeners.delete(listener); };
  }, []);

  const tipFor = useCallback((pillar: Pillar): Tip | undefined => {
    const pool = getPillarPool(phase, pillar, region);
    if (!pool.length) return undefined;
    const stored = selection?.picks[slot(phase, pillar)];
    const fromStore = stored && pool.find((t) => t.id === stored.current);
    if (fromStore) return fromStore;
    const pref = preferred?.[pillar];
    return pool.find((t) => t.id === pref) ?? pool[dayIndex() % pool.length];
  }, [selection, phase, region, preferred]);

  const swap = useCallback(async (pillar: Pillar) => {
    const base = await load();
    const pool = getPillarPool(phase, pillar, region);
    if (pool.length <= 1) return;
    const current = tipFor(pillar)?.id ?? pool[0].id;
    const state = base.picks[slot(phase, pillar)] ?? { current, seen: [current] };
    const next = nextTipId(pool.map((t) => t.id), { ...state, current });
    publish({ date: base.date, picks: { ...base.picks, [slot(phase, pillar)]: next } });
  }, [phase, region, tipFor]);

  const canSwap = useCallback((pillar: Pillar) => getPillarPool(phase, pillar, region).length > 1, [phase, region]);

  return { tipFor, swap, canSwap, ready: selection !== null };
}

type CheckIn = { energy?: number; sleep?: string; moods?: string[]; symptoms?: string[] } | undefined;

/**
 * The day's preferred tip (moved unchanged from Home so Home and Pillars use
 * the same rule): phase and region define the candidates; once the user has
 * checked in, candidates are re-ranked by her own energy, mood, sleep and
 * symptoms. The phase organises the library; it does not predict feelings.
 */
export function preferredDailyTip(phase: Phase, region: string | undefined, existingLog: CheckIn): Tip | undefined {
  const phaseTips = getTipsForPhase(phase, region);
  const day = dayIndex();
  const checkInSignals = existingLog ? [
    ...(existingLog.moods ?? []),
    ...(existingLog.symptoms ?? []),
    existingLog.sleep ?? "",
  ].join(" ").toLowerCase() : "";
  const scoredTips = phaseTips.map((tip) => {
    let score = 0;
    const energy = String(tip.energy).toLowerCase();
    const symptoms = String(tip.symptoms).toLowerCase();
    if (existingLog?.energy) {
      if (existingLog.energy <= 2 && energy.includes("low")) score += 2;
      if (existingLog.energy >= 4 && energy.includes("high")) score += 2;
      if (existingLog.energy === 3 && energy.includes("medium")) score += 1;
    }
    if (existingLog?.sleep && ["poor", "broken"].includes(existingLog.sleep.toLowerCase()) && tip.pillar === "Mind") score += 2;
    if (existingLog?.moods?.some((mood) => ["anxious", "irritable", "withdrawn"].includes(mood)) && tip.pillar === "Mind") score += 2;
    if (checkInSignals && symptoms && symptoms.split(/[\\/|,]+/).some((signal) => signal.trim().length > 3 && checkInSignals.includes(signal.trim()))) score += 3;
    return { tip, score };
  });
  const bestScore = scoredTips.reduce((best, item) => Math.max(best, item.score), 0);
  const pool = existingLog && bestScore > 0
    ? scoredTips.filter((item) => item.score === bestScore).map((item) => item.tip)
    : phaseTips;
  return pool.length ? pool[day % pool.length] : undefined;
}
