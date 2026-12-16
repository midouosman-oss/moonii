// Civil-date estimates: never measurements of ovulation or hormone levels.
export type CalendarPhase = "menstrual" | "follicular" | "ovulatory" | "luteal";
export const CALENDAR_PHASES: CalendarPhase[] = ["menstrual", "follicular", "ovulatory", "luteal"];
// Phase colours from docs/MANDEEP_DESIGN_SPEC.md §3 (Rose, Terracotta, Sage, Lavender).
export const PHASE_COLORS: Record<CalendarPhase, string> = { menstrual: "#C97B96", follicular: "#D4906A", ovulatory: "#72AA5A", luteal: "#9272C4" };
const DAY_MS = 86400000;
export function civilDay(iso: string | null | undefined): number | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number);
  if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date.getTime() / DAY_MS;
}
export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
export function isoForCivilDay(day: number): string { return new Date(day * DAY_MS).toISOString().slice(0,10); }
export function formatCivilDay(day: number, locale: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale || "en", {...options,timeZone:"UTC"}).format(new Date(day*DAY_MS));
}
export function phaseForCycleDay(day: number, length: number, period: number): CalendarPhase {
  if(day <= period) return "menstrual";
  const ov = Math.floor(length/2);
  if(day < ov) return "follicular";
  if(day < Math.min(length+1,ov+3)) return "ovulatory";
  return "luteal";
}
export function cycleDayForDate(iso: string, anchor: string | null, length: number): number | null {
  const day=civilDay(iso), start=civilDay(anchor);
  if(day===null || start===null || !Number.isInteger(length) || length<15 || length>60) return null;
  return ((day-start)%length+length)%length+1;
}
export function cycleStartForDate(iso: string, anchor: string | null, length: number): number | null {
  const date=civilDay(iso),day=cycleDayForDate(iso,anchor,length);
  return date===null || day===null ? null : date-day+1;
}
export function phaseRange(phase: CalendarPhase,length:number,period:number): [number,number] | null {
  const days=Array.from({length},(_,i)=>i+1).filter(d=>phaseForCycleDay(d,length,period)===phase);
  return days.length ? [days[0],days[days.length-1]] : null;
}
export function phaseArc(phase: CalendarPhase,length:number,period:number,circumference:number) {
  const range=phaseRange(phase,length,period);
  if(!range) return {visible:false,dasharray:`0 ${circumference}`,dashoffset:0};
  const start=(range[0]-1)/length*circumference, span=(range[1]-range[0]+1)/length*circumference;
  return {visible:true,dasharray:`${span} ${circumference-span}`,dashoffset:circumference/4-start};
}
export function countsForValues<T extends string | number>(values: readonly unknown[], options: readonly T[]): Array<{value:T;count:number}> {
  return options.map(value=>({value,count:values.filter(v=>v===value).length})).filter(row=>row.count>0);
}
export function moodLabel(id:string): string {
  const labels: Record<string,string> = {energised:"Energised",happy:"Happy",calm:"Calm",tired:"Tired",anxious:"Anxious",irritable:"Irritable",confident:"Confident",withdrawn:"Withdrawn"};
  return labels[id] ?? id;
}
