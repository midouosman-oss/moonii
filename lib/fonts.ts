import { Platform } from "react-native";

// ─── Font stacks with non-Latin script fallbacks ─────────────────────────────
//
// Cormorant Garamond and DM Sans cover Latin (and Cyrillic) only, so Arabic,
// Hindi, Bengali and Thai text used to fall back to whatever system font the
// device happened to have. We now bundle Noto fonts for those four scripts
// (assets/fonts/, loaded in app/_layout.tsx) and reference them through
// these stacks: on web the browser picks the first family that has each
// glyph, so mixed text (e.g. an Arabic label with Latin digits) renders
// correctly in one Text element.
//
// Weights: each script ships Regular + Bold. The Medium stack falls back to
// the script Regular — a barely visible difference at label sizes, and it
// saves ~620 KB of font downloads.
//
// Chinese/Japanese/Korean deliberately stay on system fonts: full Noto Sans
// CJK is ~19 MB per weight, and even subsetting to the glyphs Moonii uses
// today (~1,400–2,300 characters incl. tips) still produced ~474 KB woff2
// per weight per language. Device CJK fonts (PingFang, Hiragino, Noto Sans
// CJK) are high quality, so bundling was not worth the download.
//
// Native: fontFamily stacks are a web/CSS concept, so native keeps the plain
// family names (iOS/Android already fall back per-script on their own).

const SCRIPT_REGULAR =
  "NotoNaskhArabic_400Regular, NotoSansDevanagari_400Regular, " +
  "NotoSansBengali_400Regular, NotoSansThai_400Regular";
const SCRIPT_BOLD =
  "NotoNaskhArabic_700Bold, NotoSansDevanagari_700Bold, " +
  "NotoSansBengali_700Bold, NotoSansThai_700Bold";

const web = Platform.OS === "web";

/**
 * Signature typeface: Cormorant Garamond Italic (docs/MANDEEP_DESIGN_SPEC.md §2).
 * Used for the lowercase italic wordmark and display headings; body text is
 * DM Sans. Script locales fall back to their bundled Noto faces.
 */
export const FONT_HEADING = web
  ? `CormorantGaramond_300Light_Italic, ${SCRIPT_REGULAR}, serif`
  : "CormorantGaramond_300Light_Italic";

/** Wordmark: lowercase Cormorant Garamond Italic, calm and unhurried. */
export const FONT_BRAND = web
  ? "CormorantGaramond_300Light_Italic, serif"
  : "CormorantGaramond_300Light_Italic";

/** Body text: DM Sans Regular. */
export const FONT_BODY = web
  ? `DMSans_400Regular, ${SCRIPT_REGULAR}, sans-serif`
  : "DMSans_400Regular";

/** Medium labels: DM Sans Medium (script text uses script Regular). */
export const FONT_MEDIUM = web
  ? `DMSans_500Medium, ${SCRIPT_REGULAR}, sans-serif`
  : "DMSans_500Medium";

/** Bold labels/buttons: DM Sans Bold. */
export const FONT_BOLD = web
  ? `DMSans_700Bold, ${SCRIPT_BOLD}, sans-serif`
  : "DMSans_700Bold";

/**
 * Which bundled script fonts a language needs, keyed by the family names
 * registered in app/_layout.tsx. Only the current language's fonts are
 * downloaded (see the loader effect in _layout), so an English user never
 * pays for the Arabic/Hindi/Bengali/Thai files.
 */
export const SCRIPT_FONT_FAMILIES: Record<string, string[]> = {
  ar: ["NotoNaskhArabic_400Regular", "NotoNaskhArabic_700Bold"],
  hi: ["NotoSansDevanagari_400Regular", "NotoSansDevanagari_700Bold"],
  bn: ["NotoSansBengali_400Regular", "NotoSansBengali_700Bold"],
  th: ["NotoSansThai_400Regular", "NotoSansThai_700Bold"],
};

/**
 * Eyebrow/section labels use wide letter-spacing in Latin/Cyrillic. In
 * Arabic, Devanagari, Bengali, Thai and CJK that tracking pulls joined
 * letterforms apart, so those locales render labels untracked.
 */
const NO_TRACKING = new Set(["ar", "hi", "bn", "th", "zh", "ja", "ko"]);
export function labelTracking(language: string | undefined): { letterSpacing: number } | null {
  return language && NO_TRACKING.has(language) ? { letterSpacing: 0 } : null;
}
