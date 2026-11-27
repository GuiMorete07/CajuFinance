import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

export const palette = {
  primary: '#14543B',
  primaryDeep: '#103D2C',
  brandOrange: '#E66A32',
  orangeAccessible: '#A83D16',
  gold: '#E9B43C',
  background: '#F7F8F2',
  white: '#FFFFFF',
  leaf: '#78A95B',
  success: '#237344',
  danger: '#C24138',
  text: '#173D30',
  textMuted: '#63736B',
  border: '#DCE4DA',
  controlBorder: '#84938A',
  incomeOnDark: '#B7E49D',
  expenseOnDark: '#FFD0C5',
} as const;

export const colors = {
  background: palette.background,
  surface: palette.white,
  text: palette.text,
  textMuted: palette.textMuted,
  primaryAction: palette.primary,
  balanceSurface: palette.primaryDeep,
  accentAction: palette.orangeAccessible,
  onPrimary: palette.white,
  onAccentAction: palette.white,
  success: palette.success,
  danger: palette.danger,
  incomeOnDark: palette.incomeOnDark,
  expenseOnDark: palette.expenseOnDark,
  border: palette.border,
  controlBorder: palette.controlBorder,
  focusBorder: palette.primary,
} as const;

export const typography = StyleSheet.create({
  balance: { fontSize: 36, fontWeight: '700', lineHeight: 44, fontVariant: ['tabular-nums'] },
  screenTitle: { fontSize: 28, fontWeight: '700', lineHeight: 36 },
  sectionTitle: { fontSize: 22, fontWeight: '700', lineHeight: 28 },
  cardValue: { fontSize: 24, fontWeight: '700', lineHeight: 32, fontVariant: ['tabular-nums'] },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  button: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400', lineHeight: 18 },
} satisfies Record<string, TextStyle>);

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const layoutSpacing = {
  screenHorizontal: spacing.lg,
  sectionGap: spacing.xl,
  cardPadding: spacing.md,
  roomyCardPadding: spacing.xl,
} as const;

export const radii = {
  field: 12,
  button: 16,
  card: 20,
  featuredCard: 28,
  pill: 999,
} as const;

export const borders = StyleSheet.create({
  decorative: { borderWidth: 1, borderColor: colors.border },
  control: { borderWidth: 1, borderColor: colors.controlBorder },
  focused: { borderWidth: 2, borderColor: colors.focusBorder },
});

export const shadows = StyleSheet.create({
  surface: {
    ...Platform.select<ViewStyle>({
      ios: {
        shadowColor: palette.primaryDeep,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: { elevation: 2 },
    }),
  },
});

export const minimumTouchTarget = 48;
