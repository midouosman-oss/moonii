// Tip translations, loaded per language on web (B9).
//
// The web bundle no longer contains the 16 tip translations. The selected
// language's file (public/tips/<lang>.json, generated from data/ by
// scripts/build-tip-locales.mjs) is fetched once, then kept on the device
// (AsyncStorage) so tips stay translated offline. English needs no file.
// If a file cannot be loaded yet (first visit while offline) the original
// English tip is shown rather than nothing.
// Native builds use lib/tipLocales.native.ts, which bundles the data.
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Tip } from "@/data/tipLibrary";
import { TIP_LOCALE_VERSION, TIP_COUNT } from "@/lib/tipLocaleVersion";

export type TipCopy = Pick<Tip, "topic" | "nudge" | "explanation" | "tags">;
type LocaleTips = Record<string, TipCopy>;

const memory = new Map<string, LocaleTips>();
const inflight = new Map<string, Promise<LocaleTips | null>>();
const listeners = new Set<() => void>();

const storageKey = (lang: string) => `moonii:tips:${lang}:${TIP_LOCALE_VERSION}`;

function valid(data: unknown): data is LocaleTips {
  return !!data && typeof data === "object" && Object.keys(data as object).length === TIP_COUNT;
}

export function loadTipLocale(lang: string): Promise<LocaleTips | null> {
  if (!lang || lang === "en") return Promise.resolve(null);
  const cached = memory.get(lang);
  if (cached) return Promise.resolve(cached);
  const running = inflight.get(lang);
  if (running) return running;
  const job = (async () => {
    try {
      const stored = await AsyncStorage.getItem(storageKey(lang));
      if (stored) {
        const parsed = JSON.parse(stored);
        if (valid(parsed)) { memory.set(lang, parsed); listeners.forEach((l) => l()); return parsed; }
      }
    } catch { /* fall through to network */ }
    try {
      const res = await fetch(`/tips/${lang}.json?v=${TIP_LOCALE_VERSION}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (!valid(data)) return null;
      memory.set(lang, data);
      listeners.forEach((l) => l());
      void AsyncStorage.setItem(storageKey(lang), JSON.stringify(data)).catch(() => {});
      return data;
    } catch {
      return null; // offline on first visit: English shown until reconnected
    } finally {
      inflight.delete(lang);
    }
  })();
  inflight.set(lang, job);
  return job;
}

export function getLocalizedTip(lang: string, tipId: string): TipCopy | undefined {
  return memory.get(lang)?.[tipId];
}

/** Triggers loading of `lang` and re-renders the caller when it arrives. */
export function useTipLocale(lang: string): boolean {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    listeners.add(l);
    void loadTipLocale(lang);
    // Retry when the connection comes back (first visit while offline).
    const online = () => void loadTipLocale(lang);
    if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("online", online);
    return () => {
      listeners.delete(l);
      if (typeof window !== "undefined" && window.removeEventListener) window.removeEventListener("online", online);
    };
  }, [lang]);
  return lang === "en" || memory.has(lang);
}
