// Okere theme. Palette from CLAUDE.md (sampled from the brand palette image; confirm against source).
export const colors = {
  orange: '#CD4A06',
  orangeDark: '#A83C05',
  cream: '#F9D8B0',
  navy: '#003B5D',
  navySoft: '#4A6B80',
  green: '#4D8E3C',
  greenSoft: '#E3F0DE',
  lightBlue: '#77B1DF',
  lightBlueSoft: '#E6F1FA',
  gold: '#F2B233',
  goldSoft: '#FDF1D6',
  bg: '#FBFCFE',
  card: '#FFFFFF',
  line: '#E3E8EE',
  muted: '#8A9AA8',
  dust: '#B9B2A8',
  danger: '#B3401A',
  white: '#FFFFFF',
} as const;

export const fonts = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

export const typography = {
  hero: { fontFamily: fonts.black, fontSize: 34, color: colors.navy },
  title: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.navy },
  heading: { fontFamily: fonts.bold, fontSize: 20, color: colors.navy },
  body: { fontFamily: fonts.regular, fontSize: 17, color: colors.navy, lineHeight: 24 },
  bodyBold: { fontFamily: fonts.bold, fontSize: 17, color: colors.navy },
  small: { fontFamily: fonts.semibold, fontSize: 14, color: colors.navySoft },
  big: { fontFamily: fonts.black, fontSize: 44, color: colors.navy },
} as const;

/** Motion timings (CLAUDE.md): micro 150–300ms, celebrations 600–900ms, spring easing. */
export const motion = {
  micro: 200,
  celebrate: 800,
  spring: { damping: 12, stiffness: 220, mass: 0.8 },
} as const;
