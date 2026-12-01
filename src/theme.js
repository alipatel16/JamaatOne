import { Platform } from "react-native";

import { colors } from "./themeColors";

export { colors };

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 44,
  xxxl: 56
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 36,
  pill: 999
};

export const typography = {
  family: Platform.OS === "web"
    ? '"Mozilla Text", Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif'
    : undefined,
  display: 38,
  title: 28,
  section: 20,
  body: 15,
  caption: 12
};

export const shadows = {
  card: Platform.select({
    web: {
      boxShadow: "0 12px 34px rgba(16, 45, 41, 0.065)"
    },
    default: {
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 3
    }
  }),
  floating: Platform.select({
    web: {
      boxShadow: "0 20px 55px rgba(16, 45, 41, 0.14)"
    },
    default: {
      shadowColor: colors.shadow,
      shadowOpacity: 0.14,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 12 },
      elevation: 8
    }
  })
};
