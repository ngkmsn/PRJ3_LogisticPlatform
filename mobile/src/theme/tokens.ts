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

/** Be Vietnam Pro family names; `undefined` falls back to the system font (set by `setFontsLoaded`). */
export const font: {
  regular: string | undefined
  medium: string | undefined
  semibold: string | undefined
  bold: string | undefined
} = {
  regular: undefined,
  medium: undefined,
  semibold: undefined,
  bold: undefined,
}

/** Call once the fonts are registered so `font.*` resolves to the loaded families. */
export function setFontsLoaded(loaded: boolean): void {
  font.regular = loaded ? 'BeVietnamPro_400Regular' : undefined
  font.medium = loaded ? 'BeVietnamPro_500Medium' : undefined
  font.semibold = loaded ? 'BeVietnamPro_600SemiBold' : undefined
  font.bold = loaded ? 'BeVietnamPro_700Bold' : undefined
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
