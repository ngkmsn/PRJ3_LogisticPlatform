import { StyleSheet, Text, View } from 'react-native'
import { color, font } from '../theme/tokens'

const SIZES = {
  sm: { tile: 32, radius: 9, letter: 18, word: 18 },
  lg: { tile: 44, radius: 12, letter: 22, word: 32 },
}

/** "H" tile plus the "HUSTgo" wordmark. `tone="light"` for use on the gradient header. */
export function Logo({ size = 'sm', tone = 'dark' }: { size?: 'sm' | 'lg'; tone?: 'light' | 'dark' }) {
  const s = SIZES[size]
  const light = tone === 'light'
  return (
    <View accessibilityRole="image" accessibilityLabel="HUSTgo" style={local.row}>
      <View
        style={[
          local.tile,
          { width: s.tile, height: s.tile, borderRadius: s.radius, backgroundColor: light ? '#FFFFFF' : color.primary },
        ]}
      >
        <Text style={[local.letter, { fontSize: s.letter, color: light ? color.primary : '#FFFFFF' }]}>H</Text>
      </View>
      <Text style={[local.word, { fontSize: s.word, color: light ? '#FFFFFF' : color.primaryDark }]}>
        <Text style={{ color: light ? '#9CC0FF' : color.primary }}>HUST</Text>go
      </Text>
    </View>
  )
}

const local = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: font.bold },
  word: { fontFamily: font.bold, letterSpacing: -0.5 },
})
