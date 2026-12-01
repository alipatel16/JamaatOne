import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import Screen from "../../src/components/Screen";
import { colors, spacing } from "../../src/theme";
import useCommunityDay from "../../src/hooks/useCommunityDay";
import { getMumineenDay, getMumineenMonth } from "../../src/services/mumineenCalendar";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const phone = width < 600;
  const narrow = width < 380;
  const todayIso = useCommunityDay();
  const today = useMemo(() => getMumineenDay(todayIso), [todayIso]);
  const [browsing, setBrowsing] = useState(null);
  const [selectedIso, setSelectedIso] = useState("");
  const { year, month } = browsing || { year: today.hijriYear, month: today.hijriMonth };
  const days = useMemo(() => getMumineenMonth(year, month), [year, month]);

  function changeHijriMonth(delta) {
    const next = month + delta;
    setBrowsing({ year: year + (next < 0 ? -1 : next > 11 ? 1 : 0), month: (next + 12) % 12 });
    setSelectedIso("");
  }

  const firstWeekday = days.length ? days[0].date.getDay() : 0;
  const cells = useMemo(
    () => [...Array.from({ length: firstWeekday }, () => null), ...days],
    [days, firstWeekday]
  );
  const selected = days.find(day => day.iso === selectedIso) || days.find(day => day.iso === todayIso) || days[0];

  return (
    <Screen>
      <View style={[styles.hero, isWide && styles.heroWide]}>
        <View style={styles.heroCopy}>
          <Text style={styles.eyebrow}>HIJRI CALENDAR</Text>
          <Text style={[styles.title, phone && styles.titlePhone]}>Mumineen Calendar</Text>
          <Text style={styles.subtitle}>
            Browse the Hijri month and tap a day to see its miqaats.
          </Text>
        </View>

        <View style={[styles.monthNavigator, phone && styles.monthNavigatorPhone]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous Hijri month" style={styles.navButton} onPress={() => changeHijriMonth(-1)}>
            <Text style={styles.navText}>‹</Text>
          </Pressable>
          <View style={[styles.monthCenter, phone && styles.monthCenterPhone]}>
            <Text style={styles.hijriMonth}>{days[0].hijriMonthName}</Text>
            <Text style={styles.hijriYear}>{year} H</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Next Hijri month" style={styles.navButton} onPress={() => changeHijriMonth(1)}>
            <Text style={styles.navText}>›</Text>
          </Pressable>
        </View>
      </View>

      {!!days.length && (
        <View style={[styles.layout, isWide && styles.layoutWide]}>
          <View style={styles.calendarCard}>
            <View style={styles.weekRow}>
              {WEEKDAYS.map(day => (
                <Text key={day} style={styles.weekday}>{isWide ? day : day[0]}</Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, index) => {
                if (!day) return <View key={`blank-${index}`} style={[styles.dayCell, phone && styles.dayCellPhone, narrow && styles.dayCellNarrow]} />;
                const isSelected = day.iso === selected.iso;
                const isToday = day.iso === todayIso;

                return (
                  <Pressable
                    key={day.iso}
                    accessibilityRole="button"
                    accessibilityLabel={`${day.hijriDay} ${day.hijriMonthName}${day.events.length ? `, ${day.events.length} events` : ""}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelectedIso(day.iso)}
                    style={[
                      styles.dayCell,
                      phone && styles.dayCellPhone,
                      narrow && styles.dayCellNarrow,
                      isToday && styles.todayCell,
                      isSelected && styles.selectedCell
                    ]}
                  >
                    <Text style={[styles.hijriDay, isSelected && styles.selectedText]}>{day.hijriDay}</Text>
                    <Text style={[styles.gregorianDate, isSelected && styles.selectedSubText]}>
                      {day.date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                    </Text>
                    {day.events.length ? <View style={[styles.eventDot, isSelected && styles.eventDotSelected]} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.detailCard, phone && styles.detailCardPhone, isWide && styles.detailCardWide]}>
            <Text style={styles.detailEyebrow}>SELECTED HIJRI DATE</Text>
            <Text style={[styles.detailDay, phone && styles.detailDayPhone]}>{selected?.hijriDay || "—"}</Text>
            <Text style={styles.detailMonth}>
              {selected.hijriMonthName} {selected.hijriYear} H
            </Text>
            <View style={styles.divider} />
            <Text style={styles.gregorianLabel}>Gregorian reference</Text>
            <Text style={styles.gregorianFull}>
              {selected?.date?.toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
              }) || "—"}
            </Text>
            <View style={styles.divider} />
            <Text style={styles.gregorianLabel}>Miqaats</Text>
            {selected.events.length ? selected.events.map((event, index) => (
              <View key={`${event.title}-${index}`} style={styles.event}>
                <Text style={styles.eventTitle}>{event.title}{event.phase === "night" ? " · Night" : ""}</Text>
                {event.description ? <Text style={styles.eventDescription}>{event.description}</Text> : null}
              </View>
            )) : <Text style={styles.eventDescription}>No miqaats on this date.</Text>}
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginBottom: spacing.lg },
  heroWide: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 28 },
  heroCopy: { flex: 1, maxWidth: 620 },
  eyebrow: { color: colors.accent, fontWeight: "900", fontSize: 11, letterSpacing: 1.4 },
  title: { color: colors.text, fontSize: 31, lineHeight: 37, fontWeight: "900", marginTop: 7 },
  titlePhone: { fontSize: 27, lineHeight: 33 },
  subtitle: { color: colors.muted, lineHeight: 21, marginTop: 8, maxWidth: 610 },
  monthNavigator: { flexDirection: "row", alignItems: "center", marginTop: spacing.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 8 },
  monthNavigatorPhone: { width: "100%", justifyContent: "space-between", marginTop: spacing.md },
  monthCenter: { minWidth: 190, alignItems: "center", paddingHorizontal: 8 },
  monthCenterPhone: { minWidth: 0, flex: 1, paddingHorizontal: 4 },
  hijriMonth: { color: colors.text, fontWeight: "900", fontSize: 16, textAlign: "center" },
  hijriYear: { color: colors.muted, fontSize: 12, fontWeight: "700", marginTop: 2 },
  navButton: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  navText: { color: colors.text, fontSize: 28, lineHeight: 30 },
  layout: { gap: spacing.md },
  layoutWide: { flexDirection: "row", alignItems: "flex-start" },
  calendarCard: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 22, padding: 12 },
  weekRow: { flexDirection: "row", paddingVertical: 8 },
  weekday: { width: "14.2857%", textAlign: "center", color: colors.muted, fontSize: 11, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: { width: "14.2857%", aspectRatio: 1, minHeight: 54, borderRadius: 15, alignItems: "center", justifyContent: "center", marginVertical: 2 },
  dayCellPhone: { minHeight: 44, borderRadius: 12 },
  dayCellNarrow: { minHeight: 40, borderRadius: 10 },
  todayCell: { borderWidth: 1, borderColor: "#DDBD48" },
  selectedCell: { backgroundColor: "#1E2A24" },
  hijriDay: { color: colors.text, fontWeight: "900", fontSize: 18 },
  gregorianDate: { color: colors.muted, fontSize: 9, marginTop: 4, fontWeight: "600" },
  selectedText: { color: "#FFF" },
  selectedSubText: { color: "#D8DDD9" },
  eventDot: { position: "absolute", bottom: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.accentStrong },
  eventDotSelected: { backgroundColor: "#F5D35B" },
  detailCard: { width: "100%", backgroundColor: "#F7F2E4", borderRadius: 22, padding: 22, borderWidth: 1, borderColor: "#E9DFC4" },
  detailCardPhone: { padding: spacing.lg, borderRadius: 18 },
  detailEyebrow: { color: "#927817", fontSize: 10, letterSpacing: 1.1, fontWeight: "900" },
  detailDay: { color: "#1E2A24", fontSize: 58, lineHeight: 64, fontWeight: "900", marginTop: 10 },
  detailDayPhone: { fontSize: 48, lineHeight: 54 },
  detailMonth: { color: "#1E2A24", fontSize: 17, lineHeight: 24, fontWeight: "800" },
  divider: { height: 1, backgroundColor: "#DED3B8", marginVertical: 20 },
  gregorianLabel: { color: "#80765F", fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: .7 },
  gregorianFull: { color: "#302E28", fontSize: 16, lineHeight: 23, fontWeight: "700", marginTop: 6 },
  event: { marginTop: spacing.sm },
  eventTitle: { color: "#302E28", fontSize: 14, fontWeight: "800" },
  eventDescription: { color: "#665D4C", fontSize: 12, lineHeight: 18, marginTop: 4 },
  detailCardWide: { width: 310 },
});
