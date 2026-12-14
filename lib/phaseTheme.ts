// Original supplied moonii-v6-fixed.html phase themes.
// Pastel accents for decoration, darker ink for readable controls and text.
import type { CalendarPhase } from "./cycleCalendar";
export const PHASE_THEME: Record<CalendarPhase,{bg:string;accent:string;soft:string;ink:string;dark:string;pill:string;card:string}> = {
 menstrual:{bg:"#fdf0f5",accent:"#C97B96",soft:"#f0d0de",ink:"#8a4060",dark:"#2a1020",pill:"#f5dce8",card:"rgba(255,250,252,0.88)"},
 follicular:{bg:"#f2f7f4",accent:"#B8CEC0",soft:"#d4e6dc",ink:"#3a6050",dark:"#182820",pill:"#e2f0e8",card:"rgba(248,253,250,0.88)"},
 ovulatory:{bg:"#f7f8ee",accent:"#DFE0B0",soft:"#e8e9c0",ink:"#686840",dark:"#282810",pill:"#ebebc8",card:"rgba(252,253,244,0.88)"},
 luteal:{bg:"#fdf3ee",accent:"#E5C4B5",soft:"#edd5c5",ink:"#805040",dark:"#281808",pill:"#f0d8ca",card:"rgba(255,250,248,0.88)"},
};
