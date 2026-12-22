export const colors = {
  primary: '#16A34A',
  primaryDark: '#15803D',
  primarySoft: '#E8F7EE',
  secondary: '#183B2B',
  background: '#F4F7F5',
  surface: '#FFFFFF',
  surfaceMuted: '#EBF1ED',
  border: '#D7E2DA',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  success: '#16A34A',
  white: '#FFFFFF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 36,
    fontWeight: '700' as const,
    letterSpacing: -0.8,
  },
  title: {
    fontSize: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 22,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '600' as const,
    letterSpacing: 0.4,
  },
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  typography,
} as const;
