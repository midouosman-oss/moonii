// Daily-log synchronisation helpers (no React, no storage, no network) so the
// merge rules can be unit-tested in isolation.
//
// Why this exists: daily logs used to be uploaded as one blob that replaced
// the whole server copy, and the server copy was only read when the device had
// no logs at all. Two devices therefore silently overwrote each other's days.
//
// Rules (deterministic, idempotent):
// 1. Logs are merged per date; a date present on only one side is kept.
// 2. Each write stamps `updatedAt` (ISO). For the same date the newer stamp
//    wins. Equal stamps fall back to a stable JSON comparison, so every device
//    reaches the same answer.
// 3. A stamped entry beats an unstamped legacy entry (it was edited after this
//    fix shipped). Two unstamped legacy entries are combined: list fields are
//    unioned, single values prefer the server copy, notes are kept from both.
// 4. Deleting a day writes a tombstone `{ deleted: true, updatedAt }` instead
//    of removing the key, so the deletion reaches other devices instead of the
//    day being resurrected by the next merge.
// 5. Whenever a differing version loses, it is kept in a conflict archive
//    (max CONFLICT_LIMIT per date) so nothing is ever destroyed by a merge.

export interface SyncedLog {
  moods?: string[];
  energy?: number;
  sleep?: string;
  movement?: string[];
  nourishment?: string[];
  symptoms?: string[];
  notes?: string;
  updatedAt?: string;
  deleted?: boolean;
}

export type LogMap = Record<string, SyncedLog>;
export type ConflictMap = Record<string, SyncedLog[]>;

export const CONFLICT_LIMIT = 5;
const LIST_FIELDS = ["moods", "movement", "nourishment", "symptoms"] as const;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>)
      .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export function sameLog(a: SyncedLog | undefined, b: SyncedLog | undefined): boolean {
  return stable(a) === stable(b);
}

/** Content only (no timestamp) — used to decide whether a loser is worth archiving. */
function sameContent(a: SyncedLog, b: SyncedLog): boolean {
  const { updatedAt: _a, ...ca } = a;
  const { updatedAt: _b, ...cb } = b;
  return stable(ca) === stable(cb);
}

/** Accept only plausible log objects keyed by YYYY-MM-DD; drop anything else. */
export function sanitizeLogs(input: unknown): LogMap {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const out: LogMap = {};
  for (const [date, value] of Object.entries(input as Record<string, unknown>)) {
    if (!DATE_KEY.test(date) || !value || typeof value !== "object" || Array.isArray(value)) continue;
    out[date] = value as SyncedLog;
  }
  return out;
}

export function sanitizeConflicts(input: unknown): ConflictMap {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const out: ConflictMap = {};
  for (const [date, value] of Object.entries(input as Record<string, unknown>)) {
    if (DATE_KEY.test(date) && Array.isArray(value)) out[date] = value.filter((v) => v && typeof v === "object") as SyncedLog[];
  }
  return out;
}

function stampOf(log: SyncedLog): number | null {
  if (typeof log.updatedAt !== "string") return null;
  const t = Date.parse(log.updatedAt);
  return Number.isFinite(t) ? t : null;
}

function combineLegacy(local: SyncedLog, remote: SyncedLog): SyncedLog {
  if (remote.deleted || local.deleted) return remote.deleted ? local : remote; // keep the surviving content
  const out: SyncedLog = { ...local, ...remote };
  for (const field of LIST_FIELDS) {
    const merged = Array.from(new Set([...(remote[field] ?? []), ...(local[field] ?? [])]));
    if (merged.length) out[field] = merged;
  }
  const notes = [remote.notes?.trim(), local.notes?.trim()].filter(Boolean) as string[];
  if (notes.length) out.notes = Array.from(new Set(notes)).join("\n\n");
  return out;
}

export interface MergeResult {
  merged: LogMap;
  conflicts: ConflictMap;
}

/** Merge two log maps. Pure and idempotent: merge(merge(a,b), b) equals merge(a,b). */
export function mergeLogs(localInput: LogMap, remoteInput: LogMap, existingConflicts: ConflictMap = {}): MergeResult {
  const local = sanitizeLogs(localInput);
  const remote = sanitizeLogs(remoteInput);
  const conflicts: ConflictMap = {};
  for (const [date, list] of Object.entries(sanitizeConflicts(existingConflicts))) conflicts[date] = [...list];

  const archive = (date: string, loser: SyncedLog, winner: SyncedLog) => {
    if (sameContent(loser, winner)) return;
    const list = conflicts[date] ?? [];
    if (list.some((item) => sameLog(item, loser))) return;
    conflicts[date] = [...list, loser].slice(-CONFLICT_LIMIT);
  };

  const merged: LogMap = {};
  const dates = new Set([...Object.keys(local), ...Object.keys(remote)]);
  for (const date of Array.from(dates).sort()) {
    const l = local[date];
    const r = remote[date];
    if (!l || !r) { merged[date] = (l ?? r)!; continue; }
    if (sameLog(l, r)) { merged[date] = r; continue; }

    const tl = stampOf(l);
    const tr = stampOf(r);
    let winner: SyncedLog;
    if (tl !== null && tr !== null) {
      winner = tl > tr ? l : tr > tl ? r : stable(l) > stable(r) ? l : r;
    } else if (tl !== null || tr !== null) {
      winner = tl !== null ? l : r;
    } else {
      winner = combineLegacy(l, r);
    }
    merged[date] = winner;
    if (winner !== l) archive(date, l, winner);
    if (winner !== r) archive(date, r, winner);
  }
  return { merged, conflicts };
}

/** Logs a screen may show: tombstones and malformed keys removed, internal fields stripped. */
export function visibleLogs(logs: LogMap): Record<string, Omit<SyncedLog, "updatedAt" | "deleted">> {
  const out: Record<string, Omit<SyncedLog, "updatedAt" | "deleted">> = {};
  for (const [date, log] of Object.entries(sanitizeLogs(logs))) {
    if (log.deleted) continue;
    const { updatedAt: _u, deleted: _d, ...rest } = log;
    out[date] = rest;
  }
  return out;
}

export function stampLog(data: SyncedLog, now: Date = new Date()): SyncedLog {
  const { deleted: _d, ...rest } = data;
  return { ...rest, updatedAt: now.toISOString() };
}

export function tombstone(now: Date = new Date()): SyncedLog {
  return { deleted: true, updatedAt: now.toISOString() };
}

/** Retry policy: how many automatic retries one app session may attempt. */
export const MAX_AUTO_RETRIES = 5;
