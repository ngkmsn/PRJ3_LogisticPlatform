import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import * as Haptics from 'expo-haptics'
import { color, font, radius, space } from '../theme/tokens'

export interface ChipOption<T extends string> {
  value?: T
  label: string
}

/** Horizontal, scrollable single-select filter. `value` undefined means "All". */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: ChipOption<T>[]
  value?: T
  onChange: (value: T | undefined) => void
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={local.bar} contentContainerStyle={local.content}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable
            key={o.label}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) void Haptics.selectionAsync().catch(() => undefined)
              onChange(o.value)
            }}
            style={[local.chip, active && local.chipActive]}
          >
            <Text style={[local.text, active && local.textActive]}>{o.label}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

const local = StyleSheet.create({
  bar: { flexGrow: 0, flexShrink: 0, height: 58, backgroundColor: color.bg },
  content: { paddingHorizontal: space.lg, paddingVertical: 10, gap: space.sm, alignItems: 'center' },
  chip: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.border,
  },
  chipActive: { backgroundColor: color.primary, borderColor: color.primary },
  text: { color: color.text, fontSize: 14, lineHeight: 20, fontFamily: font.medium },
  textActive: { color: '#FFFFFF', fontFamily: font.semibold },
})
