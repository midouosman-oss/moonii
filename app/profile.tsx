import { BASE_THEME, GLASS_SURFACE, PHASE_THEME } from "@/lib/phaseTheme";
import LoadingState from "@/components/LoadingState";
import React, { useState } from "react";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, View, Text, TouchableOpacity, Modal, StyleSheet, TextInput, Platform, Share } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useCycle } from "@/context/CycleContext";
import { COUNTRIES, LANGUAGES, translate, isRTL } from "@/lib/i18n";
import { translateCountry } from "@/data/localizedCountries";
import { FONT_BODY, FONT_BOLD, FONT_MEDIUM } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";
import { daysUnit } from "@/lib/plural";
import { formatDateInput, validateDateInput } from "@/lib/dateValidation";
import { onboardingText } from "@/lib/onboardingI18n";
import { completionLabel } from "@/lib/mooniiCompletionLabels";

// Stored as ISO (YYYY-MM-DD); displayed the way the app asks for dates
// everywhere else — DD/MM/YYYY.
function displayDate(iso: string | null): string | null {
  const match = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : null;
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const { currentPhase, ready, hasOnboarded, settings, updateSettings, signOut, exportData, deleteAccount } = useCycle();
  const [exportNote,setExportNote]=useState("");
  const [deleting,setDeleting]=useState(false);
  const [confirmText,setConfirmText]=useState("");
  const [deleteBusy,setDeleteBusy]=useState(false);
  const [deleteError,setDeleteError]=useState("");
  const [picker, setPicker] = useState<"language" | "country" | null>(null);
  const [editing,setEditing]=useState<"cycle"|"name"|null>(null);
  const [name,setName]=useState("");
  const [length,setLength]=useState("");
  const [period,setPeriod]=useState("");
  const [date,setDate]=useState("");
  const [error,setError]=useState("");
  const [saving,setSaving]=useState(false);

  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const rtl=isRTL(settings.language);
  const c=(key:Parameters<typeof completionLabel>[1])=>completionLabel(settings.language,key);
  const openEditor=(kind:"cycle"|"name")=>{
    setName(settings.name);setLength(String(settings.cycleLength));setPeriod(String(settings.periodLength));
    setDate(displayDate(settings.lastPeriodStart)??"");setError("");setEditing(kind);
  };
  const persist=async()=>{
    if(saving)return;
    setError("");
    if(editing==="cycle"){
      const n=Number(length),p=Number(period);
      if(!/^\d+$/.test(length)||!/^\d+$/.test(period)||n<15||n>60||p<1||p>10){setError(c("invalidLengths"));return;}
      const result=validateDateInput(date);
      if(!result.ok||!result.iso){setError(onboardingText(settings.language,result.reason==="required"?"dateRequired":"dateInvalid"));return;}
      setSaving(true);
      try{await updateSettings({cycleLength:n,periodLength:p,lastPeriodStart:result.iso});setEditing(null);}
      catch{setError(onboardingText(settings.language,"genericError"));}
      finally{setSaving(false);}
    }else if(editing==="name"){
      setSaving(true);
      try{await updateSettings({name:name.trim()});setEditing(null);}
      catch{setError(onboardingText(settings.language,"genericError"));}
      finally{setSaving(false);}
    }
  };
  const options = picker === "language"
    ? LANGUAGES.map((item) => ({ value: item.code, label: item.label }))
    : COUNTRIES.map((item) => ({ value: item, label: translateCountry(settings.language, item) }));

  return (
    <ScrollView style={[styles.screen,{backgroundColor:PHASE_THEME[currentPhase].bg}]} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]} showsVerticalScrollIndicator={false}>
      <BrandLockup />
      <Text style={styles.heading}>{translate(settings.language, "nav_profile")}</Text>
      <View style={[styles.profileCard,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
        <View style={[styles.avatar,{backgroundColor:PHASE_THEME[currentPhase].soft}]}><Feather name="user" size={25} color={PHASE_THEME[currentPhase].ink} /></View>
        <Text style={styles.name}>{settings.name || translate(settings.language, "your_profile")}</Text>
        <Text style={styles.subtitle}>{translate(settings.language, "profile_subtitle")}</Text>
        <TouchableOpacity accessibilityRole="button" onPress={()=>openEditor("name")} style={styles.editLink}><Text style={[styles.editText,{color:PHASE_THEME[currentPhase].ink}]}>{c("editProfile")}</Text></TouchableOpacity>
      </View>
      <Text style={styles.section}>{translate(settings.language, "preferences")}</Text>
      <TouchableOpacity style={[styles.row,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]} onPress={() => setPicker("language")}>
        <View style={[styles.rowIcon,{backgroundColor:PHASE_THEME[currentPhase].soft}]}><Feather name="globe" size={17} color={PHASE_THEME[currentPhase].ink} /></View>
        <View style={styles.rowText}><Text style={styles.rowTitle}>{translate(settings.language, "profile_language")}</Text><Text style={styles.rowValue}>{LANGUAGES.find((item) => item.code === settings.language)?.label ?? "English"}</Text></View>
        <Feather name="chevron-right" size={18} color={PHASE_THEME[currentPhase].ink} />
      </TouchableOpacity>
      <TouchableOpacity style={[styles.row,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]} onPress={() => setPicker("country")}>
        <View style={[styles.rowIcon,{backgroundColor:PHASE_THEME[currentPhase].soft}]}><Feather name="map-pin" size={17} color={PHASE_THEME[currentPhase].ink} /></View>
        <View style={styles.rowText}><Text style={styles.rowTitle}>{translate(settings.language, "country_region")}</Text><Text style={styles.rowValue}>{settings.country || settings.region ? translateCountry(settings.language, settings.country || settings.region || "") : translate(settings.language, "not_set")}</Text></View>
        <Feather name="chevron-right" size={18} color={PHASE_THEME[currentPhase].ink} />
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="switch" accessibilityState={{checked:!!settings.notificationsEnabled}} style={[styles.row,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]} onPress={async()=>{try{await updateSettings({notificationsEnabled:!settings.notificationsEnabled});}catch{setError(onboardingText(settings.language,"genericError"));}}}>
        <View style={[styles.rowIcon,{backgroundColor:PHASE_THEME[currentPhase].soft}]}><Feather name="bell" size={17} color={PHASE_THEME[currentPhase].ink}/></View>
        <View style={styles.rowText}><Text style={styles.rowTitle}>{c("reminderPreference")}</Text><Text style={styles.rowValue}>{c("reminderBody")}</Text></View>
        <Text style={styles.rowValue}>{c(settings.notificationsEnabled?"enabled":"disabled")}</Text>
      </TouchableOpacity>
      {error && !editing?<Text accessibilityRole="alert" style={styles.rowValue}>{error}</Text>:null}
      <Text style={styles.section}>{translate(settings.language, "cycle_settings")}</Text>
      <View style={[styles.settingCard,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]}>
        <Text style={styles.rowTitle}>{translate(settings.language, "usual_cycle_length")}</Text><Text style={styles.rowValue}>{settings.cycleLength} {daysUnit(settings.language, settings.cycleLength, translate(settings.language, "days_unit"))}</Text>
        <View style={[styles.settingDivider,{backgroundColor:PHASE_THEME[currentPhase].soft}]} />
        <Text style={styles.rowTitle}>{translate(settings.language, "period_length")}</Text><Text style={styles.rowValue}>{settings.periodLength} {daysUnit(settings.language, settings.periodLength, translate(settings.language, "period_unit"))}</Text>
        <View style={styles.settingDivider} />
        <Text style={styles.rowTitle}>{translate(settings.language, "last_period_started")}</Text><Text style={styles.rowValue}>{displayDate(settings.lastPeriodStart) || translate(settings.language, "not_set")}</Text>
        <TouchableOpacity testID="edit-cycle-settings" accessibilityRole="button" onPress={()=>openEditor("cycle")} style={styles.editLink}><Text style={[styles.editText,{color:PHASE_THEME[currentPhase].ink}]}>{c("editCycle")}</Text></TouchableOpacity>
      </View>
      <View style={[styles.settingCard,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]} testID="profile-privacy"><Text style={[styles.rowTitle,rtl&&{textAlign:"right"}]}>{c("privacy")}</Text><Text style={[styles.rowValue,{lineHeight:19},rtl&&{textAlign:"right"}]}>{c("privacyBody")}</Text></View>
      <TouchableOpacity testID="export-data" accessibilityRole="button" style={[styles.row,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]} onPress={async()=>{
        // B8 data export: a JSON copy of this account's Moonii data.
        const json=JSON.stringify(exportData(),null,2);
        try{
          if(Platform.OS==="web"&&typeof document!=="undefined"){
            const blob=new Blob([json],{type:"application/json"});
            const url=URL.createObjectURL(blob);
            const a=document.createElement("a");a.href=url;a.download=`moonii-data-${new Date().toISOString().slice(0,10)}.json`;
            document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
          }else{await Share.share({message:json});}
          setExportNote(translate(settings.language,"export_ready"));
        }catch{setExportNote(onboardingText(settings.language,"genericError"));}
      }}>
        <View style={[styles.rowIcon,{backgroundColor:PHASE_THEME[currentPhase].soft}]}><Feather name="download" size={17} color={PHASE_THEME[currentPhase].ink} /></View>
        <View style={styles.rowText}><Text style={styles.rowTitle}>{translate(settings.language,"export_data")}</Text><Text style={styles.rowValue}>{exportNote||translate(settings.language,"export_data_body")}</Text></View>
        <Feather name="chevron-right" size={18} color={PHASE_THEME[currentPhase].ink} />
      </TouchableOpacity>
      <TouchableOpacity style={[styles.row,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]} onPress={async () => { try { await signOut(); router.replace("/"); } catch { setError(onboardingText(settings.language,"genericError")); } }}>
        <View style={[styles.rowIcon,{backgroundColor:PHASE_THEME[currentPhase].soft}]}><Feather name="log-out" size={17} color={PHASE_THEME[currentPhase].ink} /></View>
        <View style={styles.rowText}><Text style={styles.rowTitle}>{translate(settings.language, "sign_out")}</Text></View>
        <Feather name="chevron-right" size={18} color={PHASE_THEME[currentPhase].ink} />
      </TouchableOpacity>
      <TouchableOpacity testID="delete-account" accessibilityRole="button" style={[styles.row,{backgroundColor:PHASE_THEME[currentPhase].card,shadowColor:PHASE_THEME[currentPhase].accent}]} onPress={()=>{setConfirmText("");setDeleteError("");setDeleting(true);}}>
        <View style={[styles.rowIcon,{backgroundColor:PHASE_THEME[currentPhase].soft}]}><Feather name="trash-2" size={17} color={PHASE_THEME[currentPhase].ink} /></View>
        <View style={styles.rowText}><Text style={styles.rowTitle}>{translate(settings.language,"delete_account")}</Text></View>
        <Feather name="chevron-right" size={18} color={PHASE_THEME[currentPhase].ink} />
      </TouchableOpacity>
      <Modal visible={deleting} transparent animationType="fade" onRequestClose={()=>{if(!deleteBusy)setDeleting(false);}}>
        <View style={styles.backdrop}><View testID="delete-sheet" style={[styles.sheet,{backgroundColor:PHASE_THEME[currentPhase].card}]}>
          <Text style={[styles.sheetTitle,rtl&&{textAlign:"right"}]}>{translate(settings.language,"delete_account")}</Text>
          <Text style={[styles.rowValue,{color:BASE_THEME.dark,fontSize:14,lineHeight:21},rtl&&{textAlign:"right"}]}>{translate(settings.language,"delete_account_body")}</Text>
          <Text style={styles.fieldLabel}>{translate(settings.language,"delete_account_type")}</Text>
          <TextInput testID="delete-confirm-input" accessibilityLabel={translate(settings.language,"delete_account_type")} value={confirmText} onChangeText={setConfirmText} autoCapitalize="characters" autoCorrect={false} style={[styles.field,{borderColor:PHASE_THEME[currentPhase].pill}]}/>
          {deleteError?<Text accessibilityRole="alert" style={{color:BASE_THEME.ink,marginTop:8,fontFamily:FONT_BODY}}>{deleteError}</Text>:null}
          <TouchableOpacity testID="delete-confirm" accessibilityRole="button" disabled={deleteBusy||confirmText.trim().toUpperCase()!==translate(settings.language,"delete_account_word")} onPress={async()=>{
            setDeleteBusy(true);setDeleteError("");
            try{await deleteAccount();setDeleting(false);router.replace("/");}
            catch{setDeleteError(translate(settings.language,"delete_account_failed"));}
            finally{setDeleteBusy(false);}
          }} style={[styles.saveButton,{backgroundColor:BASE_THEME.dark,opacity:deleteBusy||confirmText.trim().toUpperCase()!==translate(settings.language,"delete_account_word")?0.4:1}]}><Text style={{color:"#fff",fontFamily:FONT_BOLD}}>{translate(settings.language,"delete_account_button")}</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={deleteBusy} onPress={()=>setDeleting(false)} style={styles.editLink}><Text style={[styles.editText,{color:PHASE_THEME[currentPhase].ink}]}>{translate(settings.language,"cancel")}</Text></TouchableOpacity>
        </View></View>
      </Modal>
      <Modal visible={editing!==null} transparent animationType="fade" onRequestClose={()=>{if(!saving)setEditing(null);}}>
        <View style={styles.backdrop}><View style={[styles.sheet,{backgroundColor:PHASE_THEME[currentPhase].card}]}>
          <Text style={[styles.sheetTitle,rtl&&{textAlign:"right"}]}>{editing==="cycle"?c("editCycle"):c("editProfile")}</Text>
          {editing==="cycle"?<>
            <Text style={styles.fieldLabel}>{translate(settings.language,"usual_cycle_length")}</Text>
            <TextInput testID="profile-cycle-length" accessibilityLabel={translate(settings.language,"usual_cycle_length")} value={length} onChangeText={setLength} keyboardType="number-pad" maxLength={2} style={[styles.field,{borderColor:PHASE_THEME[currentPhase].pill,backgroundColor:PHASE_THEME[currentPhase].card}]}/>
            <Text style={styles.fieldLabel}>{translate(settings.language,"period_length")}</Text>
            <TextInput testID="profile-period-length" accessibilityLabel={translate(settings.language,"period_length")} value={period} onChangeText={setPeriod} keyboardType="number-pad" maxLength={2} style={styles.field}/>
            <Text style={styles.fieldLabel}>{translate(settings.language,"last_period_started")}</Text>
            <TextInput testID="profile-period-date" accessibilityLabel={translate(settings.language,"last_period_started")} value={date} onChangeText={v=>setDate(formatDateInput(v))} placeholder="DD/MM/YYYY" keyboardType="number-pad" maxLength={10} style={styles.field}/>
          </>:<>
            <Text style={styles.fieldLabel}>{c("name")}</Text><TextInput accessibilityLabel={c("name")} value={name} onChangeText={setName} maxLength={80} style={[styles.field,{borderColor:PHASE_THEME[currentPhase].pill,backgroundColor:PHASE_THEME[currentPhase].card},rtl&&{textAlign:"right"}]}/>
          </>}
          {error?<Text accessibilityRole="alert" style={{color:BASE_THEME.ink,marginTop:8,fontFamily:FONT_BODY}}>{error}</Text>:null}
          <TouchableOpacity testID="profile-save-settings" accessibilityRole="button" disabled={saving} onPress={persist} style={[styles.saveButton,{backgroundColor:PHASE_THEME[currentPhase].ink,opacity:saving?0.5:1}]}><Text style={{color:"#fff",fontFamily:FONT_BOLD}}>{c("save")}</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={saving} onPress={()=>setEditing(null)} style={styles.editLink}><Text style={[styles.editText,{color:PHASE_THEME[currentPhase].ink}]}>{translate(settings.language,"cancel")}</Text></TouchableOpacity>
        </View></View>
      </Modal>
      <Modal visible={!!picker} transparent animationType="fade" onRequestClose={() => setPicker(null)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet,{backgroundColor:PHASE_THEME[currentPhase].card}]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{picker === "language" ? translate(settings.language, "choose_language") : translate(settings.language, "choose_country")}</Text>
              <TouchableOpacity onPress={() => setPicker(null)}><Feather name="x" size={20} color={PHASE_THEME[currentPhase].ink} /></TouchableOpacity>
            </View>
            <ScrollView>
              {options.map((item) => (
                <TouchableOpacity key={item.value} style={[styles.option,{borderBottomColor:PHASE_THEME[currentPhase].pill}]} onPress={() => {
                  if (picker === "language") void updateSettings({ language: item.value });
                  else void updateSettings({ country: item.value, region: item.value });
                  setPicker(null);
                }}>
                  <Text style={[styles.optionText,{color:PHASE_THEME[currentPhase].dark}]}>{item.label}</Text>
                  {(picker === "language" ? settings.language === item.value : settings.country === item.value)
                    ? <Feather name="check" size={17} color={PHASE_THEME[currentPhase].ink} />
                    : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fieldLabel:{fontFamily:FONT_MEDIUM,color:BASE_THEME.dark,marginTop:12,marginBottom:4},
  field:{borderWidth:1,borderColor:BASE_THEME.pill,backgroundColor:"#fff",borderRadius:12,padding:12,fontFamily:FONT_BODY,fontSize:15,color:BASE_THEME.dark,minHeight:44},
  saveButton:{backgroundColor:BASE_THEME.dark,padding:14,borderRadius:12,alignItems:"center",marginTop:16},
  editLink:{minHeight:44,justifyContent:"center",alignItems:"center",marginTop:8},
  editText:{fontFamily:FONT_BOLD,color:BASE_THEME.dark,fontSize:13},
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  eyebrow: { color: BASE_THEME.muted, letterSpacing: 3, fontSize: 10, fontFamily: FONT_BOLD },
  heading: { color: BASE_THEME.dark, fontSize: 18, fontFamily: FONT_BOLD, marginTop: 5, marginBottom: 18 },
  profileCard: { ...GLASS_SURFACE,  shadowColor: BASE_THEME.accent, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 2, borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 22, padding: 22, alignItems: "center", marginBottom: 25 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: BASE_THEME.soft, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  name: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 18 },
  subtitle: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 12, marginTop: 4 },
  section: { color: BASE_THEME.muted, fontFamily: FONT_BOLD, fontSize: 10, letterSpacing: 1.5, marginBottom: 10, marginLeft: 2 },
  row: { ...GLASS_SURFACE,  shadowColor: BASE_THEME.accent, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 3 }, elevation: 1, borderWidth: 1, borderColor: BASE_THEME.border, flexDirection: "row", alignItems: "center", backgroundColor: BASE_THEME.card, padding: 15, borderRadius: 20, marginBottom: 9 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: BASE_THEME.soft, alignItems: "center", justifyContent: "center", marginRight: 12 },
  rowText: { flex: 1 },
  rowTitle: { color: BASE_THEME.dark, fontFamily: FONT_MEDIUM, fontSize: 13 },
  rowValue: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 12, marginTop: 4 },
  settingCard: { ...GLASS_SURFACE,  shadowColor: BASE_THEME.accent, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 3 }, elevation: 1, borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 20, padding: 16, marginBottom: 20 },
  settingDivider: { height: 1, backgroundColor: BASE_THEME.soft, marginVertical: 12 },
  backdrop: { flex: 1, backgroundColor: "rgba(26,16,21,0.4)", justifyContent: "center", padding: 18 },
  sheet: { maxHeight: "82%", backgroundColor: BASE_THEME.bg, borderRadius: 22, padding: 18 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sheetTitle: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 17 },
  option: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BASE_THEME.pill, paddingVertical: 8 },
  optionText: { color: BASE_THEME.dark, fontFamily: FONT_BODY, fontSize: 13 },
});
