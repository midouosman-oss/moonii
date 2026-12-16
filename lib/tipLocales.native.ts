// Native (iOS/Android): tip translations are bundled with the app, so they
// are always available offline. Same API as lib/tipLocales.ts (web).
import { getLocalizedTip as fromData } from "@/data/localizedTips";
import type { Tip } from "@/data/tipLibrary";

export type TipCopy = Pick<Tip, "topic" | "nudge" | "explanation" | "tags">;

export function loadTipLocale(): Promise<null> { return Promise.resolve(null); }
export function getLocalizedTip(lang: string, tipId: string): TipCopy | undefined { return fromData(lang, tipId); }
export function useTipLocale(): boolean { return true; }
