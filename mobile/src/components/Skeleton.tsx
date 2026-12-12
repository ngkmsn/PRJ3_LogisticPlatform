import { useEffect, useState } from 'react'
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native'
import { color, radius as r, shadow, space } from '../theme/tokens'

/** Grey placeholder block with a slow pulsing opacity. */
export function Skeleton({ width, height, radius = 8 }: { width: DimensionValue; height: number; radius?: number }) {
  const [opacity] = useState(() => new Animated.Value(0.5))
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [opacity])
  return <Animated.View style={[local.block, { width, height, borderRadius: radius, opacity }]} />
}

/** `count` placeholder cards shaped like an order card, for list loading states. */
export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <View accessibilityLabel="Đang tải" style={local.list}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={local.card}>
          <View style={local.rowBetween}>
            <Skeleton width="45%" height={16} />
            <Skeleton width={72} height={22} radius={r.pill} />
          </View>
          <Skeleton width="80%" height={12} />
          <Skeleton width="60%" height={12} />
        </View>
      ))}
    </View>
  )
}

const local = StyleSheet.create({
  block: { backgroundColor: '#E4E7EC' },
  list: { padding: space.lg, gap: space.md },
  card: { backgroundColor: color.card, borderRadius: r.lg, padding: space.lg, gap: space.md, ...shadow.card },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
})
