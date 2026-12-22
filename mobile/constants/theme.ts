export const fonts = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semiBold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
} as const;

export const colors = {
  background: '#FCFBF7',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F1EA',
  border: '#E5E3DB',
  borderStrong: '#D3D1C7',
  textPrimary: '#152E27',
  textSecondary: '#606C67',
  primary: '#006548',
  primaryDark: '#004E37',
  primarySoft: '#E1F3E9',
  mint: '#E1F3E9',
  secondary: '#152E27',
  swap: '#D4FF91',
  free: '#FFF1C6',
  error: '#AA3931',
  errorSoft: '#FBEAE8',
  warning: '#9A6B16',
  warningSoft: '#FFF1C6',
  success: '#006548',
  white: '#FFFFFF',
  unreadDot: '#E2553B',
  avatarAmber: '#FCEBD2',
  avatarLavender: '#E6E4FA',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  gutter: 22,
  gridGap: 14,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 15,
  lg: 17,
  xl: 22,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 23,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 21,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
  },
} as const;

export const theme = {
  fonts,
  colors,
  spacing,
  radius,
  typography,
} as const;
