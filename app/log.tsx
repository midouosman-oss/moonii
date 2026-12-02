import React from "react";
import { ScrollView, Text, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translateOption } from "@/lib/i18n";

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const { ready, hasOnboarded, settings, getAllLogs } = useCycle();
  if (!ready) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const logs = Object.entries(getAllLogs()).sort(([a], [b]) => b.localeCompare(a));
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }}>
      <Text style={styles.eyebrow}>MOONII</Text>
      <Text style={styles.heading}>{translate(settings.language, "daily_log")}</Text>
      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}><Text style={styles.addButtonText}>{translate(settings.language, "today_log")}</Text></TouchableOpacity>
      {logs.length === 0 ? (
        <View style={styles.card}><Text style={styles.body}>Your saved daily entries will appear here.</Text></View>
      ) : logs.map(([date, entry]) => (
        <View key={date} style={styles.card}>
          <Text style={styles.date}>{date}</Text>
          {entry.moods?.length ? <Text style={styles.body}>Mood: {entry.moods.map((v) => translateOption(settings.language, v)).join(", ")}</Text> : null}
          {entry.energy ? <Text style={styles.body}>Energy: {entry.energy}/5</Text> : null}
          {entry.sleep ? <Text style={styles.body}>Sleep: {translateOption(settings.language, entry.sleep)}</Text> : null}
          {entry.movement?.length ? <Text style={styles.body}>Movement: {entry.movement.map((v) => translateOption(settings.language, v)).join(", ")}</Text> : null}
          {entry.nourishment?.length ? <Text style={styles.body}>Nourishment: {entry.nourishment.map((v) => translateOption(settings.language, v)).join(", ")}</Text> : null}
          {entry.symptoms?.length ? <Text style={styles.body}>Symptoms: {entry.symptoms.map((v) => translateOption(settings.language, v)).join(", ")}</Text> : null}
          {entry.notes ? <Text style={styles.body}>Notes: {entry.notes}</Text> : null}
        </View>
      ))}
      <LogModal visible={modalVisible} phaseColor={phaseColors[currentPhase]} phase={currentPhase} language={settings.language} onClose={() => setModalVisible(false)} onSave={handleSave} initialLog={getLog(today)} />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fdf6f4" },
  eyebrow: { color: "#c0a0b0", letterSpacing: 3, fontSize: 10, fontFamily: "DMSans_700Bold" },
  heading: { color: "#1a1015", fontSize: 32, fontFamily: "CormorantGaramond_300Light_Italic", marginTop: 5, marginBottom: 18 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 18, marginBottom: 12 },
  addButton: { backgroundColor: "#C97B96", borderRadius: 14, padding: 14, alignItems: "center", marginBottom: 16 },
  addButtonText: { color: "#fff", fontFamily: "DMSans_700Bold", fontSize: 13 },
  date: { color: "#3a2030", fontFamily: "DMSans_700Bold", fontSize: 14, marginBottom: 8 },
  body: { color: "#8e7480", fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 21, marginTop: 3 },
});
