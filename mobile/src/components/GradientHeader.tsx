import { LinearGradient } from 'expo-linear-gradient'
import type { ReactNode } from 'react'
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, radius, space } from '../theme/tokens'

/** Navy → blue header band; pads itself below the status bar / notch. */
export function GradientHeader({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets()
  return (
    <LinearGradient
      colors={[color.primaryDark, color.primary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[local.header, { paddingTop: insets.top + space.md }, style]}
    >
      {children}
    </LinearGradient>
  )
}

const local = StyleSheet.create({
  header: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xxl,
    borderBottomLeftRadius: radius.lg + 6,
    borderBottomRightRadius: radius.lg + 6,
  },
})
