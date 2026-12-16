// Moonii visual tokens. Source of truth: docs/MANDEEP_DESIGN_SPEC.md (Design Ethos).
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

// ─── Brand palette — docs/MANDEEP_DESIGN_SPEC.md §3 (Design Ethos) ─────────
// The eight approved colours. Every other value below is derived from these
// by a fixed formula (scripts/derive-theme.py documents it), never picked by eye:
//   bg   = 7% phase colour over Cream      pill = 14%      soft = 24%
//   ink  = phase colour darkened toward Deep Plum until text contrast is
//          ≥ 4.6:1 on the soft tint and on white (WCAG AA for normal text)
// Phase colours themselves are decorative (arcs, dots, chips, borders); text
// and button fills use `ink` so contrast never depends on a pastel.
export const BRAND = {
  rose: "#C97B96",
  terracotta: "#D4906A",
  sage: "#72AA5A",
  lavender: "#9272C4",
  deepPlum: "#1A0E14",
  plum: "#2E1A24",
  blush: "#F5E8EE",
  cream: "#FDF6F4",
} as const;

export const BASE_THEME = {
  bg: BRAND.cream,
  accent: BRAND.rose,
  soft: BRAND.blush,
  dark: BRAND.deepPlum,
  // Plum lifted 25% toward Cream: 6.9:1 on Cream, used for secondary text.
  muted: "#625158",
  ink: "#855063",
  card: "rgba(255,255,255,0.86)",
  glow: "rgba(201,123,150,0.18)",
  pill: "#F6E5E7",
  border: "rgba(255,255,255,0.9)",
} as const;

type PhaseTokens = {bg:string;accent:string;soft:string;muted:string;ink:string;dark:string;glow:string;pill:string;card:string};

export const PHASE_THEME: Record<CalendarPhase, PhaseTokens> = {
  menstrual: { bg:"#F9EDED", accent:BRAND.rose, soft:"#F1D8DD", muted:"#855063", ink:"#855063", dark:BRAND.deepPlum, glow:"rgba(201,123,150,0.22)", pill:"#F6E5E7", card:"rgba(255,255,255,0.86)" },
  follicular: { bg:"#FAEFEA", accent:BRAND.terracotta, soft:"#F3DED3", muted:"#845845", ink:"#845845", dark:BRAND.deepPlum, glow:"rgba(212,144,106,0.22)", pill:"#F7E8E1", card:"rgba(255,255,255,0.86)" },
  ovulatory: { bg:"#F3F1E9", accent:BRAND.sage, soft:"#DCE4CF", muted:"#4E6A3D", ink:"#4E6A3D", dark:BRAND.deepPlum, glow:"rgba(114,170,90,0.22)", pill:"#EAEBDE", card:"rgba(255,255,255,0.86)" },
  luteal: { bg:"#F6EDF1", accent:BRAND.lavender, soft:"#E3D6E8", muted:"#6C528C", ink:"#6C528C", dark:BRAND.deepPlum, glow:"rgba(146,114,196,0.22)", pill:"#EEE4ED", card:"rgba(255,255,255,0.86)" },
};
