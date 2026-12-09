import { StyleSheet, Text, View } from 'react-native'
import { color, font } from '../theme/tokens'

/** Up to two initials: first and last word ("Nguyễn Văn An" → "NA"). */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View
      accessibilityLabel={name}
      style={[local.circle, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={[local.text, { fontSize: Math.round(size * 0.4) }]}>{initials(name)}</Text>
    </View>
  )
}

const local = StyleSheet.create({
  circle: { backgroundColor: color.primarySoft, alignItems: 'center', justifyContent: 'center' },
  text: { color: color.primary, fontFamily: font.bold },
})
