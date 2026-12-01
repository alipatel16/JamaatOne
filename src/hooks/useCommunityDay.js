import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { communityToday } from "../utils/communityDate";

export default function useCommunityDay() {
  const [day, setDay] = useState(communityToday);
  useFocusEffect(useCallback(() => {
    let timer;
    function refresh() {
      clearTimeout(timer);
      const today = communityToday();
      setDay(today);
      const nextMidnight = Date.parse(`${today}T00:00:00+05:30`) + 86_400_000;
      timer = setTimeout(refresh, Math.max(1, nextMidnight - Date.now()));
    }
    refresh();
    const subscription = AppState.addEventListener("change", state => { if (state === "active") refresh(); });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, []));
  return day;
}
