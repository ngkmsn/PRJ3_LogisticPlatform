import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { DayBar } from '../features/driverStats'
import { colors } from './ui'

// Blue/red pass the colour-blind separation check; green/red does not (deuteranopia).
const DELIVERED = colors.primary
const FAILED = colors.danger
const CHART_HEIGHT = 140

/** Delivered and failed orders per day as stacked bars. Tap a bar to read its numbers. */
export function DailyBars({ days }: { days: DayBar[] }) {
  const [selected, setSelected] = useState(days.length - 1)
  const max = Math.max(1, ...days.map((d) => d.delivered + d.failed))
  const day = days[selected]

  return (
    <View>
      <View style={local.legend}>
        <LegendItem color={DELIVERED} label="Delivered" />
        <LegendItem color={FAILED} label="Failed" />
      </View>
      <Text style={local.readout} accessibilityLiveRegion="polite">
        {day.isToday ? 'Today' : day.label}: {day.delivered} delivered · {day.failed} failed
      </Text>
      <View style={local.plot}>
        {days.map((d, i) => {
          const deliveredH = (d.delivered / max) * CHART_HEIGHT
          const failedH = (d.failed / max) * CHART_HEIGHT
          return (
            <Pressable
              key={d.label}
              style={local.column}
              onPress={() => setSelected(i)}
              accessibilityRole="button"
              accessibilityLabel={`${d.label}: ${d.delivered} delivered, ${d.failed} failed`}
            >
              <View style={[local.track, i === selected && local.trackSelected]}>
                {failedH > 0 ? (
                  <View style={[local.bar, { height: failedH, backgroundColor: FAILED }, local.top]} />
                ) : null}
                {failedH > 0 && deliveredH > 0 ? <View style={{ height: 2 }} /> : null}
                {deliveredH > 0 ? (
                  <View style={[local.bar, { height: deliveredH, backgroundColor: DELIVERED }, failedH === 0 && local.top]} />
                ) : null}
              </View>
              <Text style={[local.axis, i === selected && local.axisSelected]}>{d.isToday ? 'Today' : d.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={local.legendItem}>
      <View style={[local.swatch, { backgroundColor: color }]} />
      <Text style={local.legendText}>{label}</Text>
    </View>
  )
}

const local = StyleSheet.create({
  legend: { flexDirection: 'row', gap: 16, marginBottom: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 2 },
  legendText: { color: colors.muted, fontSize: 13 },
  readout: { color: colors.text, fontWeight: '600', marginBottom: 8 },
  plot: { flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  column: { flex: 1, alignItems: 'center' },
  track: { height: CHART_HEIGHT, width: '70%', maxWidth: 28, justifyContent: 'flex-end', borderRadius: 4 },
  trackSelected: { backgroundColor: '#eef3fe' },
  bar: { width: '100%' },
  top: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { color: colors.muted, fontSize: 11, marginTop: 4, marginBottom: 2 },
  axisSelected: { color: colors.text, fontWeight: '700' },
})
