import { StyleSheet, View } from 'react-native'
import { color, radius } from '../theme/tokens'

/** Thin rounded progress track; `value` is clamped to 0..1. */
export function ProgressBar({ value }: { value: number }) {
  const v = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={local.track}
    >
      <View style={[local.fill, { width: `${v * 100}%` }]} />
    </View>
  )
}

const local = StyleSheet.create({
  track: { height: 6, borderRadius: radius.pill, backgroundColor: color.primarySoft, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: color.primary },
})
