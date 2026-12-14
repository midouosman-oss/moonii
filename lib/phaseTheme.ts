// Moonii visual tokens, transcribed from the supplied moonii-v6-fixed HTML.
import { Platform } from "react-native";
import type { CalendarPhase } from "./cycleCalendar";
// Web uses real backdrop blur. React Native keeps the same frosted-glass
// language with translucent phase-tinted fills, a bright edge and native
// elevation/shadow; this avoids introducing an extra native module solely
// for a decorative effect.
export const GLASS_SURFACE = Platform.OS === "web"
  ? ({ backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)" } as any)
  : ({
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.9)",
      elevation: 3,
    } as any);
export const GLASS_NAV = Platform.OS === "web"
  ? ({ backdropFilter: "blur(28px)", WebkitBackdropFilter: "blur(28px)" } as any)
  : ({
      backgroundColor: "rgba(255,255,255,0.9)",
      borderTopColor: "rgba(255,255,255,0.95)",
      elevation: 12,
    } as any);

export const BASE_THEME = {
  bg: "#fdf6f4",
  accent: "#C97B96",
  soft: "#f5dce6",
  dark: "#2a1818",
  muted: "#9a7870",
  card: "rgba(255,251,250,0.96)",
  glow: "rgba(201,123,150,0.2)",
  pill: "#f5e6e2",
  border: "rgba(255,255,255,0.9)",
} as const;

export const PHASE_THEME: Record<CalendarPhase, {bg:string;accent:string;soft:string;muted:string;ink:string;dark:string;glow:string;pill:string;card:string}> = {
  menstrual: { bg:"#fdf0f5", accent:"#C97B96", soft:"#f0d0de", muted:"#8a4060", ink:"#8a4060", dark:"#2a1020", glow:"rgba(201,123,150,0.25)", pill:"#f5dce8", card:"rgba(255,250,252,0.88)" },
  follicular: { bg:"#f2f7f4", accent:"#B8CEC0", soft:"#d4e6dc", muted:"#3a6050", ink:"#3a6050", dark:"#182820", glow:"rgba(184,206,192,0.25)", pill:"#e2f0e8", card:"rgba(248,253,250,0.88)" },
  ovulatory: { bg:"#f7f8ee", accent:"#DFE0B0", soft:"#e8e9c0", muted:"#686840", ink:"#686840", dark:"#282810", glow:"rgba(223,224,176,0.25)", pill:"#ebebc8", card:"rgba(252,253,244,0.88)" },
  luteal: { bg:"#fdf3ee", accent:"#E5C4B5", soft:"#edd5c5", muted:"#805040", ink:"#805040", dark:"#281808", glow:"rgba(229,196,181,0.25)", pill:"#f0d8ca", card:"rgba(255,250,248,0.88)" },
};
