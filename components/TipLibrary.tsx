import React, {useState} from "react";
import { PHASE_COLORS as SPEC_PHASE_COLORS } from "@/lib/cycleCalendar";
import { BASE_THEME, GLASS_SURFACE } from "@/lib/phaseTheme";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { PHASE_THEME } from "@/lib/phaseTheme";
import type { Phase } from "@/context/CycleContext";
import { getTipsForPhase, type Tip } from "@/data/tipLibrary";
import { useTipSelection } from "@/lib/tipSelection";
import { translate, isRTL } from "@/lib/i18n";
import { getLocalizedTip, useTipLocale } from "@/lib/tipLocales";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM, labelTracking } from "@/lib/fonts";


const PILLAR_KEYS: Record<Tip["pillar"], string> = {
  Nourishment: "nourishment",
  Movement: "movement",
  Mind: "mind",
};

const PHASE_COLORS: Record<Phase, string> = SPEC_PHASE_COLORS;

/** First sentence of the explanation: the gentle rationale line (D5). */
function rationale(text: string): string {
  const match = text.trim().match(/^[\s\S]*?[.!?。！？](?=\s|$)/);
  return (match ? match[0] : text).trim();
}

export function TipCard({ tip, language, compact = false, phase, onOpen, onSwap }: { tip: Tip; language: string; compact?: boolean; phase: Phase; onOpen?:()=>void; onSwap?:()=>void }) {
  useTipLocale(language);
  const localized = getLocalizedTip(language, tip.id);
  const pillar = translate(language, PILLAR_KEYS[tip.pillar]);
  // Tip energy values include ranges ("Low - Medium") and "All", none of which
  // are i18n keys. Normalise to the first level so the label never renders a
  // raw key; "All" means no energy qualifier, so the label is omitted.
  const energyLevel = tip.energy.toLowerCase().split(/[^a-z]+/)[0];
  const energy = ["low", "medium", "high"].includes(energyLevel)
    ? translate(language, `energy_${energyLevel}`)
    : "";
  const color = PHASE_COLORS[phase];
  const rtl = isRTL(language);
  const [expanded,setExpanded]=useState(false);
  const theme=PHASE_THEME[phase];
  if(compact){
    const explanation=localized?.explanation ?? tip.explanation;
    return <View testID={`tip-card-${tip.pillar.toLowerCase()}`} style={[styles.card,styles.compactCard,{backgroundColor:theme.card,shadowColor:theme.accent}]}>
      <Pressable testID={`pillar-tip-${tip.pillar.toLowerCase()}`} accessibilityRole="button" accessibilityState={onOpen?undefined:{expanded}} onPress={()=>onOpen?onOpen():setExpanded(!expanded)} style={[styles.pillarRow,rtl&&styles.rtlRow]}>
        <View style={[styles.pillarIcon,{backgroundColor:theme.soft}]}><Feather name={tip.pillar==="Movement"?"activity":tip.pillar==="Mind"?"moon":"coffee"} size={25} color={theme.ink}/></View>
        <View style={{flex:1}}>
          <Text style={[styles.pillarName,{color:theme.ink},rtl&&styles.rtlText]}>{pillar}</Text>
          <Text testID={`tip-nudge-${tip.pillar.toLowerCase()}`} style={[styles.pillarNudge,{color:theme.dark},rtl&&styles.rtlText]}>{localized?.nudge ?? tip.nudge}</Text>
          {expanded?null:<Text testID={`tip-why-${tip.pillar.toLowerCase()}`} numberOfLines={2} style={[styles.pillarWhy,{color:theme.ink},rtl&&styles.rtlText]}>{rationale(explanation)}</Text>}
        </View>
        <Feather name={expanded?"chevron-down":rtl?"chevron-left":"chevron-right"} size={18} color={theme.ink}/>
      </Pressable>
      {expanded?<View style={[styles.expanded,{borderTopColor:theme.pill}]}><Text style={[styles.explanation,rtl&&styles.rtlText]}>{explanation}</Text></View>:null}
      {onSwap?<Pressable testID={`swap-tip-${tip.pillar.toLowerCase()}`} accessibilityRole="button" accessibilityLabel={`${translate(language,"swap_tip")} · ${pillar}`} onPress={onSwap} style={[styles.swapButton,rtl&&styles.rtlRow]}><Feather name="refresh-cw" size={13} color={theme.ink}/><Text style={[styles.swapText,{color:theme.ink}]}>{translate(language,"swap_tip")}</Text></Pressable>:null}
    </View>;
  }

  return (
    <View style={[styles.card, compact && styles.compactCard, {backgroundColor:theme.card,shadowColor:theme.accent}]}>
      <View style={[styles.topRow, rtl && styles.rtlRow]}>
        <Text style={[styles.pillar, { color: theme.ink }, rtl && styles.rtlText]}>{pillar}</Text>
        {energy ? <Text style={[styles.energy, rtl && styles.rtlText]}>{energy.toUpperCase()}</Text> : null}
      </View>
      <Text style={[styles.nudge, {color:theme.dark}, rtl && styles.rtlText]}>{localized?.nudge ?? tip.nudge}</Text>
      {compact ? <Text style={[styles.explanation, rtl && styles.rtlText]}>{localized?.explanation ?? tip.explanation}</Text> : <>
        <Text style={[styles.topic, rtl && styles.rtlText]}>{localized?.topic ?? tip.topic}</Text>
        <Text style={[styles.explanation, rtl && styles.rtlText]}>{localized?.explanation ?? tip.explanation}</Text>
        <View style={[styles.tags, rtl && styles.rtlRow]}>
          {(localized?.tags ?? tip.tags).map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={[styles.tagText, rtl && styles.rtlText]}>{tag}</Text>
            </View>
          ))}
        </View>
      </>}
    </View>
  );
}

export default function TipLibrary({ phase, region, language = "en", compact = false, pillar, excludeTipId, preferredTip }: { phase: Phase; region?: string; language?: string; compact?: boolean; pillar?: Tip["pillar"]; excludeTipId?: string; preferredTip?: Tip }) {
  const selection = useTipSelection(phase, region, preferredTip ? { [preferredTip.pillar]: preferredTip.id } : undefined);
  const allTips = getTipsForPhase(phase, region);
  const pillarTips = pillar ? allTips.filter((tip) => tip.pillar === pillar) : allTips;
  const tips = excludeTipId ? pillarTips.filter((tip) => tip.id !== excludeTipId) : pillarTips;
  const visibleTips = compact
    ? (["Movement","Mind","Nourishment"] as const).flatMap(p => { const t = selection.tipFor(p); return t ? [t] : []; })
    : tips;
  const rtl = isRTL(language);
  return (
    <View style={styles.section}>
      {pillar || compact ? null : <Text style={[styles.eyebrow, labelTracking(language), rtl && styles.rtlText]}>{translate(language, "daily_care")}</Text>}
      <Text style={[styles.heading, rtl && styles.rtlText]}>{pillar ? translate(language, PILLAR_KEYS[pillar]) : compact ? translate(language, "today_plan") : translate(language, "care_heading", { phase: translate(language, phase) })}</Text>
      {pillar ? null : <Text style={[styles.subheading, rtl && styles.rtlText]}>{translate(language, "care_subheading")}</Text>}
      {visibleTips.map((tip) => <TipCard key={tip.id} tip={tip} language={language} compact={compact} phase={phase} onSwap={compact && selection.canSwap(tip.pillar) ? () => { void selection.swap(tip.pillar); } : undefined} />)}
      <Text style={[styles.disclaimer, rtl && styles.rtlText]}>{translate(language, "disclaimer")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 22 },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  rtlRow: { flexDirection: "row-reverse" },
  eyebrow: { fontFamily: FONT_BOLD, fontSize: 9, letterSpacing: 2.5, color: BASE_THEME.muted, marginBottom: 8, marginLeft: 2 },
  heading: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 26, lineHeight: 30, color: BASE_THEME.dark, marginBottom: 5 },
  subheading: { fontFamily: FONT_BODY, fontSize: 12, lineHeight: 19, color: BASE_THEME.muted, marginBottom: 14 },
  card: { ...GLASS_SURFACE,  borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 20, padding: 18, marginBottom: 12, shadowColor: BASE_THEME.accent, shadowOpacity: 0.04, shadowRadius: 14, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  compactCard: { borderRadius:20,paddingVertical: 16, paddingHorizontal: 18, marginBottom: 10, shadowOpacity: 0.08, elevation: 1 },
  pillarRow:{flexDirection:"row",alignItems:"center",gap:14},
  pillarIcon:{width:52,height:52,borderRadius:14,alignItems:"center",justifyContent:"center"},
  pillarName:{fontFamily:FONT_BOLD,fontSize:13,marginBottom:3},
  pillarNudge:{fontFamily:FONT_MEDIUM,fontSize:14,lineHeight:20},
  pillarWhy:{fontFamily:FONT_BODY,fontStyle:"italic",fontSize:12,lineHeight:18,marginTop:4},
  swapButton:{flexDirection:"row",alignItems:"center",alignSelf:"flex-end",gap:6,marginTop:10,minHeight:32,paddingHorizontal:4},
  swapText:{fontFamily:FONT_MEDIUM,fontSize:12},
  expanded:{borderTopWidth:1,marginTop:14,paddingTop:12},
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 9 },
  pillar: { fontFamily: FONT_BOLD, fontSize: 13, letterSpacing: 0.2 },
  energy: { fontFamily: FONT_BOLD, fontSize: 8, letterSpacing: 1.2, color: BASE_THEME.muted },
  nudge: { fontFamily: FONT_MEDIUM, fontSize: 14, lineHeight: 20, color: BASE_THEME.dark, marginBottom: 5 },
  topic: { fontFamily: FONT_MEDIUM, fontSize: 10, color: BASE_THEME.muted, marginBottom: 9 },
  explanation: { fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21, color: BASE_THEME.dark },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  tag: { backgroundColor: BASE_THEME.bg, borderRadius: 30, paddingHorizontal: 9, paddingVertical: 5 },
  tagText: { fontFamily: FONT_BODY, fontSize: 9, color: BASE_THEME.muted },
  disclaimer: { fontFamily: FONT_BODY, fontSize: 10, lineHeight: 16, color: BASE_THEME.muted, marginTop: 2 },
});
