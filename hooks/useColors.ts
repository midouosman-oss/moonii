import { BASE_THEME, PHASE_THEME } from "@/lib/phaseTheme";

// Kept as a hook-compatible accessor for existing and future screens.
export function useColors() {
  return {
    ...BASE_THEME,
    phases: {
      menstrual: PHASE_THEME.menstrual.accent,
      follicular: PHASE_THEME.follicular.accent,
      ovulatory: PHASE_THEME.ovulatory.accent,
      luteal: PHASE_THEME.luteal.accent,
    },
  };
}
