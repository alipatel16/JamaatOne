import React, { useEffect, useMemo, useState } from "react";
import * as Location from "expo-location";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import Screen from "../../src/components/Screen";
import LoadingView from "../../src/components/LoadingView";
import { colors, spacing } from "../../src/theme";
import { clockInZone, deviceTimeZone, fromIsoDate, getPrayerCalendar, getPrayerTimes, nearestPrayer, prayerTime, toIsoDate } from "../../src/services/islamicData";
import { getMumineenDay } from "../../src/services/mumineenCalendar";

const PRAYER_DEFINITIONS = [
  { key: "sihori", name: "Sihori end", short: "Sihori", group: "MORNING" },
  { key: "fajr", name: "Fajr Azaan", short: "Fajr", group: "MORNING" },
  { key: "sunrise", name: "Sunrise", short: "Sunrise", group: "MORNING" },
  { key: "zawaal", name: "Zawaal", short: "Zawaal", group: "AFTERNOON" },
  { key: "zohr_end", name: "Zohr end", short: "Zohr end", group: "AFTERNOON", end: true },
  { key: "asr_end", name: "Asr end", short: "Asr end", group: "AFTERNOON", end: true },
  { key: "maghrib", name: "Maghrib", short: "Maghrib", group: "EVENING" },
  { key: "maghrib_end", name: "Maghrib end", short: "Maghrib end", group: "EVENING", end: true },
  { key: "nisful_layl", name: "Nisful Layl", short: "Nisful Layl", group: "EVENING" },
  { key: "nisful_layl_end", name: "Nisful Layl end", short: "Layl end", group: "EVENING", end: true }
];

const GROUP_LABELS = { MORNING: "Morning", AFTERNOON: "Afternoon", EVENING: "Evening" };

export default function NamazScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const phone = width < 600;
  const narrow = width < 380;
  const [selectedDate, setSelectedDate] = useState(() => toIsoDate(new Date()));
  const [location, setLocation] = useState(null);
  const [locationName, setLocationName] = useState("Current location");
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState("");
  const [mode, setMode] = useState("DAY");
  const [revision, setRevision] = useState(0);
  const [schedule, setSchedule] = useState(null);
  const [clockTick, setClockTick] = useState(Date.now());
  const scheduleDate = mode === "DAY" ? selectedDate : selectedDate.slice(0, 7) + "-01";
  const scheduleKey = JSON.stringify([location, mode, scheduleDate, revision]);
  const currentSchedule = schedule?.key === scheduleKey ? schedule : null;

  useEffect(() => {
    requestLocation();
  }, []);

  useEffect(() => {
    if (!location) return;
    const controller = new AbortController();
    const load = mode === "DAY" ? getPrayerTimes : getPrayerCalendar;
    load({ ...location, date: scheduleDate, signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setSchedule({ key: scheduleKey, data });
    }).catch(error => {
      if (!controller.signal.aborted) setSchedule({ key: scheduleKey, error: error.message || "Unable to load prayer timings." });
    });
    return () => controller.abort();
  }, [location, mode, scheduleDate, scheduleKey]);

  useEffect(() => {
    const timer = setInterval(() => setClockTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  async function requestLocation() {
    try {
      setLocationLoading(true);
      setLocationError("");
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocation(null);
        setLocationError("Allow location access to see prayer timings for where you are.");
        return;
      }

      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coords = { latitude: current.coords.latitude, longitude: current.coords.longitude };
      setLocation({ ...coords, timezone: deviceTimeZone() });
      setLocationName("Current location");
      // Expo reverse geocoding is only available on native platforms.
      if (Platform.OS === "web") return;
      try {
        const [place] = await Location.reverseGeocodeAsync(coords);
        if (place) setLocationName([place.city || place.subregion, place.region].filter(Boolean).join(", ") || "Current location");
      } catch {
        // Coordinates are enough for prayer times when a place name is unavailable.
      }
    } catch (error) {
      setLocationError(error.message || "Unable to find your current location.");
    } finally {
      setLocationLoading(false);
    }
  }

  function changeDate(delta) {
    setSelectedDate(current => {
      const date = fromIsoDate(current);
      if (mode === "MONTH") date.setMonth(date.getMonth() + delta, 1);
      else date.setDate(date.getDate() + delta);
      return toIsoDate(date);
    });
  }

  const prayerItems = useMemo(() => {
    if (mode !== "DAY" || !currentSchedule?.data) return [];
    return PRAYER_DEFINITIONS.flatMap(item => {
      const time = prayerTime(currentSchedule.data.timings[item.key]);
      return time ? [{ ...item, ...time }] : [];
    });
  }, [mode, currentSchedule]);

  const nearest = useMemo(() => {
    if (!location || !prayerItems.length) return null;
    const now = clockInZone(new Date(clockTick), location.timezone);
    return selectedDate === now.date ? nearestPrayer(prayerItems.filter(item => !item.end), now) : null;
  }, [location, prayerItems, selectedDate, clockTick]);

  const hijriDay = useMemo(() => getMumineenDay(selectedDate), [selectedDate]);

  if (locationLoading && !location && !locationError) return <LoadingView />;

  return (
    <Screen>
      <View style={[styles.hero, isWide && styles.heroWide]}>
        <View style={styles.heroCopy}>
          <Text style={styles.eyebrow}>LOCATION-BASED NAMAAZ</Text>
          <Text style={[styles.title, phone && styles.titlePhone]}>Timings that move with you.</Text>
          <Text style={styles.subtitle}>
            Daily and monthly timings from Mumineen.org for your current location.
          </Text>
        </View>

        <View style={[styles.locationCard, phone && styles.locationCardPhone]}>
          <Text style={styles.locationLabel}>YOUR LOCATION</Text>
          <Text style={styles.locationValue}>{locationName}</Text>
          {location ? (
            <Text style={styles.coordinates}>
              {location.latitude.toFixed(3)}, {location.longitude.toFixed(3)}
            </Text>
          ) : null}
        </View>
      </View>

      {locationError ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Location unavailable</Text>
          <Text style={styles.errorText}>{locationError}</Text>
          <Pressable style={styles.permissionButton} onPress={requestLocation}>
            <Text style={styles.permissionText}>Try location again</Text>
          </Pressable>
        </View>
      ) : null}

      {location ? (
        <>
          <View style={styles.toolbar}>
            <View style={[styles.segmented, phone && styles.segmentedPhone]}>
              {["DAY", "MONTH"].map(item => (
                <Pressable key={item} onPress={() => setMode(item)} style={[styles.segment, mode === item && styles.segmentActive]}>
                  <Text style={[styles.segmentText, mode === item && styles.segmentTextActive]}>{item === "DAY" ? "Day" : "Month"}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.dateNavigator}>
              <Pressable accessibilityRole="button" accessibilityLabel={mode === "DAY" ? "Previous day" : "Previous month"} style={styles.dateButton} onPress={() => changeDate(-1)}><Text style={styles.dateButtonText}>‹</Text></Pressable>
              <View style={styles.dateTextWrap}>
                <Text style={styles.datePrimary}>{fromIsoDate(selectedDate).toLocaleDateString("en-IN", mode === "DAY" ? { weekday: "short", day: "numeric", month: "long" } : { month: "long", year: "numeric" })}</Text>
                {mode === "DAY" ? <Text style={styles.dateSecondary}>{hijriDay.hijriDay} {hijriDay.hijriMonthName} {hijriDay.hijriYear} H</Text> : null}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={mode === "DAY" ? "Next day" : "Next month"} style={styles.dateButton} onPress={() => changeDate(1)}><Text style={styles.dateButtonText}>›</Text></Pressable>
            </View>
          </View>

          {!currentSchedule ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} accessibilityLabel="Loading prayer timings" />
          ) : currentSchedule.error ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Prayer timings unavailable</Text>
              <Text style={styles.errorText}>{currentSchedule.error}</Text>
              <Pressable style={styles.permissionButton} onPress={() => setRevision(value => value + 1)}>
                <Text style={styles.permissionText}>Retry timings</Text>
              </Pressable>
            </View>
          ) : mode === "DAY" ? (
            <View style={[styles.contentLayout, isWide && styles.contentLayoutWide]}>
              <View style={[styles.nowCard, phone && styles.nowCardPhone, isWide && styles.nowCardWide]}>
                <Text style={styles.nowEyebrow}>{nearest ? "NEAREST TO CURRENT TIME" : "SELECTED DATE"}</Text>
                <Text style={styles.nowPrayer}>{nearest?.name || "Prayer schedule"}</Text>
                <Text style={styles.nowTime}>{nearest?.time || fromIsoDate(selectedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</Text>
                {nearest ? (
                  <Text style={styles.nowHint}>Highlighted below based on the current time.</Text>
                ) : (
                  <Text style={styles.nowHint}>Nearest-time highlighting is shown only for today.</Text>
                )}
              </View>

              <View style={styles.groupList}>
                {Object.entries(GROUP_LABELS).map(([group, label]) => (
                  <View key={group} style={styles.groupSection}>
                    <Text style={styles.groupTitle}>{label}</Text>
                    {prayerItems.filter(item => item.group === group).map(item => {
                      const active = nearest?.key === item.key;
                      return (
                        <View key={item.key} style={[styles.prayerCard, narrow && styles.prayerCardNarrow, active && styles.prayerCardActive]}>
                          <View>
                            <Text style={[styles.prayerName, active && styles.prayerNameActive]}>{item.name}</Text>
                            <Text style={[styles.prayerMeta, active && styles.prayerMetaActive]}>{active ? "Nearest now" : GROUP_LABELS[item.group]}</Text>
                          </View>
                          <View style={styles.timeColumn}>
                            <Text style={[styles.prayerTime, active && styles.prayerTimeActive]}>{item.time}</Text>
                            {item.date > selectedDate ? <Text style={styles.prayerMeta}>Next day</Text> : null}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.monthCard}>
              <Text style={styles.monthTitle}>Monthly prayer timings</Text>
              <Text style={styles.monthSubtitle}>Swipe or scroll sideways to see all timings. * Indicates after midnight the next day.</Text>
              <ScrollView horizontal contentContainerStyle={styles.monthScrollContent}>
                <View style={styles.monthTable}>
                  <View style={styles.monthHeader}>
                    <Text style={[styles.monthCell, styles.monthDate]}>Date</Text>
                    {PRAYER_DEFINITIONS.map(item => <Text key={item.key} style={styles.monthCell}>{item.short}</Text>)}
                  </View>
                  {currentSchedule.data.map(day => (
                    <Pressable key={day.date} style={styles.monthRow} onPress={() => { setSelectedDate(day.date); setMode("DAY"); }}>
                      <Text style={[styles.monthCell, styles.monthDate]}>{fromIsoDate(day.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</Text>
                      {PRAYER_DEFINITIONS.map(item => {
                        const time = prayerTime(day.timings[item.key]);
                        return <Text key={item.key} style={styles.monthCell}>{time?.time || "—"}{time?.date > day.date ? "*" : ""}</Text>;
                      })}
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginBottom: spacing.lg },
  heroWide: { flexDirection: "row", gap: 26, alignItems: "flex-end", justifyContent: "space-between" },
  heroCopy: { flex: 1, maxWidth: 640 },
  eyebrow: { color: colors.accent, fontWeight: "900", fontSize: 11, letterSpacing: 1.3 },
  title: { color: colors.text, fontSize: 31, lineHeight: 37, fontWeight: "900", marginTop: 7 },
  titlePhone: { fontSize: 27, lineHeight: 33 },
  subtitle: { color: colors.muted, lineHeight: 21, marginTop: 8, maxWidth: 610 },
  locationCard: { marginTop: spacing.lg, minWidth: 230, backgroundColor: "#EEF4F0", borderRadius: 18, padding: 16, borderWidth: 1, borderColor: "#D9E4DD" },
  locationCardPhone: { minWidth: 0, width: "100%", marginTop: spacing.md },
  locationLabel: { color: "#64806D", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  locationValue: { color: "#1D3325", fontWeight: "900", fontSize: 16, marginTop: 5 },
  coordinates: { color: "#718078", fontSize: 11, marginTop: 3 },
  errorCard: { backgroundColor: "#FFF3F1", borderColor: "#F0CCC7", borderWidth: 1, borderRadius: 18, padding: spacing.md, marginBottom: spacing.md },
  errorTitle: { color: "#9F3029", fontWeight: "900", fontSize: 16 },
  errorText: { color: "#7C4E49", marginTop: 5, lineHeight: 19 },
  permissionButton: { alignSelf: "flex-start", backgroundColor: "#9F3029", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, marginTop: 12 },
  permissionText: { color: "#FFF", fontWeight: "800" },
  toolbar: { gap: 12, marginBottom: spacing.md },
  segmented: { flexDirection: "row", alignSelf: "flex-start", backgroundColor: "#ECEAE5", borderRadius: 13, padding: 4 },
  segmentedPhone: { alignSelf: "stretch" },
  segment: { minWidth: 76, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 10, alignItems: "center" },
  segmentActive: { backgroundColor: colors.surface },
  segmentText: { color: colors.muted, fontWeight: "800", fontSize: 12 },
  segmentTextActive: { color: colors.text },
  dateNavigator: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 7 },
  dateButton: { width: 40, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  dateButtonText: { color: colors.text, fontSize: 27, lineHeight: 29 },
  dateTextWrap: { flex: 1, alignItems: "center", paddingHorizontal: 8 },
  datePrimary: { color: colors.text, fontSize: 14, fontWeight: "900", textAlign: "center" },
  dateSecondary: { color: colors.muted, fontSize: 11, marginTop: 2, textAlign: "center" },
  contentLayout: { gap: spacing.md },
  contentLayoutWide: { flexDirection: "row", alignItems: "flex-start" },
  nowCard: { backgroundColor: "#1F2D27", borderRadius: 22, padding: 22 },
  nowCardPhone: { padding: spacing.lg, borderRadius: 18 },
  nowCardWide: { width: 300 },
  nowEyebrow: { color: "#DCCB82", fontSize: 10, letterSpacing: 1.1, fontWeight: "900" },
  nowPrayer: { color: "#FFF", fontSize: 25, fontWeight: "900", marginTop: 12 },
  nowTime: { color: "#F0D467", fontSize: 42, lineHeight: 48, fontWeight: "900", marginTop: 5 },
  nowHint: { color: "#C9D0CC", lineHeight: 19, fontSize: 12, marginTop: 16 },
  groupList: { flex: 1, gap: 18 },
  groupSection: { gap: 9 },
  groupTitle: { color: colors.muted, textTransform: "uppercase", letterSpacing: .8, fontSize: 11, fontWeight: "900", marginLeft: 2 },
  prayerCard: { minHeight: 72, borderRadius: 18, paddingHorizontal: 17, paddingVertical: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  prayerCardNarrow: { paddingHorizontal: spacing.sm },
  prayerCardActive: { backgroundColor: "#FFF4C4", borderColor: "#E1C45A" },
  prayerName: { color: colors.text, fontWeight: "900", fontSize: 16 },
  prayerNameActive: { color: "#3E3513" },
  prayerMeta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  prayerMetaActive: { color: "#8A772C", fontWeight: "700" },
  prayerTime: { color: colors.text, fontSize: 22, fontWeight: "900" },
  prayerTimeActive: { color: "#6F5900" },
  monthCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 14, overflow: "hidden" },
  monthTitle: { color: colors.text, fontWeight: "900", fontSize: 18 },
  monthSubtitle: { color: colors.muted, marginTop: 4, marginBottom: 14, fontSize: 12 },
  monthTable: { minWidth: 880, flex: 1 },
  monthScrollContent: { flexGrow: 1, paddingBottom: 2 },
  timeColumn: { alignItems: "flex-end" },
  loading: { marginVertical: spacing.xl },
  monthHeader: { flexDirection: "row", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.background },
  monthRow: { flexDirection: "row", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  monthCell: { flex: 1, textAlign: "center", color: colors.text, fontSize: 11 },
  monthDate: { flex: 1.25, textAlign: "left", paddingLeft: 6, fontWeight: "800" }
});
