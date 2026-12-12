import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, Text, View } from 'react-native'
import { color, font, space } from '../theme/tokens'

export interface TimelineItem {
  key: string
  title: string
  detail?: string
  time?: string
  state: 'done' | 'current' | 'failed' | 'upcoming'
}

/** Vertical step list: filled dots for done steps, a ring for the current one, grey for upcoming. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <View>
      {items.map((item, i) => {
        const last = i === items.length - 1
        const nextReached = !last && items[i + 1].state !== 'upcoming'
        return (
          <View key={item.key} style={local.row}>
            <View style={local.rail}>
              <Dot state={item.state} />
              {last ? null : <View style={[local.line, nextReached && local.lineDone]} />}
            </View>
            <View style={[local.body, last && local.bodyLast]}>
              <View style={local.titleRow}>
                <Text
                  style={[
                    local.title,
                    item.state === 'upcoming' && local.titleUpcoming,
                    item.state === 'failed' && local.titleFailed,
                  ]}
                >
                  {item.title}
                </Text>
                {item.time ? <Text style={local.time}>{item.time}</Text> : null}
              </View>
              {item.detail ? <Text style={local.detail}>{item.detail}</Text> : null}
            </View>
          </View>
        )
      })}
    </View>
  )
}

function Dot({ state }: { state: TimelineItem['state'] }) {
  if (state === 'done') {
    return (
      <View style={[local.dot, { backgroundColor: color.primary }]}>
        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
      </View>
    )
  }
  if (state === 'failed') {
    return (
      <View style={[local.dot, { backgroundColor: color.danger }]}>
        <Ionicons name="close" size={12} color="#FFFFFF" />
      </View>
    )
  }
  if (state === 'current') {
    return (
      <View style={[local.dot, local.current]}>
        <View style={local.currentInner} />
      </View>
    )
  }
  return <View style={[local.dot, local.upcoming]} />
}

const DOT = 20

const local = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  rail: { width: DOT, alignItems: 'center' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center' },
  current: { backgroundColor: color.primarySoft, borderWidth: 2, borderColor: color.primary },
  currentInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.primary },
  upcoming: { backgroundColor: color.card, borderWidth: 2, borderColor: color.border },
  line: { flex: 1, width: 2, minHeight: 16, backgroundColor: color.border, marginVertical: 2 },
  lineDone: { backgroundColor: color.primary },
  body: { flex: 1, paddingBottom: space.lg, gap: 2 },
  bodyLast: { paddingBottom: 0 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, minHeight: DOT, alignItems: 'center' },
  title: { flexShrink: 1, fontSize: 14, fontFamily: font.semibold, color: color.text },
  titleUpcoming: { color: color.muted, fontFamily: font.regular },
  titleFailed: { color: color.danger },
  time: { fontSize: 12, fontFamily: font.regular, color: color.muted },
  detail: { fontSize: 13, fontFamily: font.regular, color: color.muted, lineHeight: 18 },
})
