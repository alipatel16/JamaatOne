import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { upcomingMumineenEvents } from "../services/mumineenCalendar";
import { colors, spacing } from "../theme";
import Button from "./Button";
import Card from "./Card";

export default function DashboardMiqaats({ today }) {
  const [expanded, setExpanded] = useState(false);
  const days = useMemo(() => upcomingMumineenEvents(today), [today]);
  const todaysEvents = days.find(day => day.iso === today);
  const upcoming = days.filter(day => day.iso > today);

  function renderDay(day, label) {
    return <View key={day.iso} style={styles.day}>
      <Text style={styles.date}>{label} · {day.hijriDay} {day.hijriMonthName}</Text>
      {day.events.map((event, index) => <Text key={`${event.title}-${index}`} style={styles.event}>
        {event.title}{event.phase === "night" ? " · Night" : ""}
      </Text>)}
    </View>;
  }

  return <Card>
    <View style={styles.header}>
      <Text style={styles.title}>Calendar events</Text>
      <Button title="Open calendar" compact variant="outline" onPress={() => router.push("/(app)/calendar")} />
    </View>
    {todaysEvents ? renderDay(todaysEvents, "Today") : <Text style={styles.date}>No miqaats today.</Text>}
    <Text style={styles.upcoming}>Next 30 days</Text>
    {upcoming.length ? (expanded ? upcoming : upcoming.slice(0, 5)).map(day =>
      renderDay(day, day.date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }))
    ) : <Text style={styles.date}>No upcoming miqaats.</Text>}
    {upcoming.length > 5 ? <View style={styles.action}>
      <Button title={expanded ? "Show less" : "Show all upcoming dates"} compact variant="outline" onPress={() => setExpanded(value => !value)} />
    </View> : null}
  </Card>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginBottom: spacing.sm },
  title: { color: colors.text, fontSize: 20, fontWeight: "900" },
  upcoming: { color: colors.text, fontSize: 15, fontWeight: "800", marginTop: spacing.md },
  day: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  date: { color: colors.muted, fontSize: 12, lineHeight: 18, fontWeight: "700" },
  event: { color: colors.text, fontSize: 14, lineHeight: 21, marginTop: 3 },
  action: { alignSelf: "flex-start", marginTop: spacing.md }
});
