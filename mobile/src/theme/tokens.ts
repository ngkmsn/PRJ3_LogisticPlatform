export const color = {
  primary: '#1D5BD8',
  primaryDark: '#0B2A6B',
  primarySoft: '#E6EEFC',
  bg: '#F5F6F8',
  card: '#FFFFFF',
  text: '#1A1F2B',
  muted: '#7A8394',
  border: '#ECEEF2',
  danger: '#E5484D',
  dangerSoft: '#FDECEC',
  success: '#22A06B',
  successSoft: '#E3F5EC',
  warning: '#9A6400',
  warningSoft: '#FFF4E0',
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 }

export const radius = { sm: 10, md: 14, lg: 18, pill: 999 }

/**
 * Be Vietnam Pro family names (registered in the root layout via useFonts). These are fixed
 * constants, safe to use in module-level StyleSheet.create; if a font fails to load, React Native
 * falls back to the system font.
 */
export const font = {
  regular: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  semibold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
}

export const shadow = {
  card: {
    shadowColor: '#0B2A6B',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
}
