import { useWindowDimensions, type ViewStyle } from "react-native";

// ─── Desktop layout ──────────────────────────────────────────────────────────
//
// Moonii is mobile-first (Mandeep's spec), and on a wide browser window the
// single phone column stretched edge to edge. At desktop widths (>= 1024px)
// screens now sit in a centred, comfortable column instead: content is
// capped at DESKTOP_MAX_WIDTH and centred, with roomier side padding. Home
// additionally splits its cards into two columns (see app/index.tsx).
// Below 1024px nothing changes — the mobile layout is untouched.

export const DESKTOP_BREAKPOINT = 1024;
export const DESKTOP_MAX_WIDTH = 1080;

export function useIsDesktop(): boolean {
  const { width } = useWindowDimensions();
  return width >= DESKTOP_BREAKPOINT;
}

/**
 * Content-container style for a screen's ScrollView: on desktop, cap and
 * centre the column; on mobile, no-op. Merge after the screen's own
 * padding so desktop padding wins.
 */
export function desktopContentStyle(
  isDesktop: boolean,
  maxWidth: number = DESKTOP_MAX_WIDTH,
): ViewStyle {
  if (!isDesktop) return {};
  return {
    width: "100%",
    maxWidth,
    alignSelf: "center",
    paddingHorizontal: 40,
  };
}

/** Narrower reading column for single-column screens (Cycle, Log, …). */
export const DESKTOP_READING_WIDTH = 760;
