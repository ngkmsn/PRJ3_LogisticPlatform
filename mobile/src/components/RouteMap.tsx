import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, Polyline } from 'react-native-maps'
import { getOrderDirections } from '../api/endpoints'
import { formatDistance, regionFor, routePoints } from '../features/navigation'
import { Card, colors, ErrorText, Muted } from './ui'

/** Road route from the driver's last reported position to the customer, with distance, time and turn-by-turn steps. */
export function RouteMap({ orderId }: { orderId: string }) {
  const directions = useQuery({
    queryKey: ['driver-directions', orderId],
    queryFn: () => getOrderDirections(orderId),
    // The route starts at the driver's last GPS fix, so refresh it as the driver moves.
    refetchInterval: 60_000,
  })
  const [showSteps, setShowSteps] = useState(false)

  if (directions.isPending) {
    return (
      <Card>
        <Muted>Calculating the route…</Muted>
      </Card>
    )
  }
  if (directions.isError) {
    return (
      <Card>
        <ErrorText>Route unavailable: {directions.error.message}</ErrorText>
      </Card>
    )
  }

  const d = directions.data
  const points = routePoints(d.geometry)
  const region = regionFor(points)
  const steps = d.steps.filter((s) => s.instruction)

  return (
    <Card>
      <View style={local.summary}>
        <Text style={local.big}>{formatDistance(d.distanceMeters)}</Text>
        <Text style={local.big}>~{d.durationMinutes} min</Text>
      </View>
      {d.fallback ? <Muted>No road route found: straight-line estimate.</Muted> : null}
      {region ? (
        <View style={local.mapBox}>
          <MapView style={StyleSheet.absoluteFill} initialRegion={region} scrollEnabled zoomEnabled pitchEnabled={false}>
            <Polyline coordinates={points} strokeColor={colors.primary} strokeWidth={4} />
            <Marker coordinate={points[0]} title="You" pinColor={colors.primary} />
            <Marker coordinate={points[points.length - 1]} title="Customer" pinColor={colors.danger} />
          </MapView>
        </View>
      ) : null}
      {steps.length > 0 ? (
        <Pressable onPress={() => setShowSteps((v) => !v)} accessibilityRole="button">
          <Text style={local.link}>{showSteps ? 'Hide directions' : `Show directions (${steps.length} steps)`}</Text>
        </Pressable>
      ) : null}
      {showSteps
        ? steps.map((s, i) => (
            <View key={i} style={local.step}>
              <Text style={local.stepNo}>{i + 1}</Text>
              <Text style={{ flex: 1, color: colors.text }}>{s.instruction}</Text>
              <Text style={{ color: colors.muted }}>{formatDistance(s.distanceMeters)}</Text>
            </View>
          ))
        : null}
    </Card>
  )
}

const local = StyleSheet.create({
  summary: { flexDirection: 'row', justifyContent: 'space-between' },
  big: { fontSize: 18, fontWeight: '700', color: colors.text },
  mapBox: { height: 220, borderRadius: 10, overflow: 'hidden', marginVertical: 8 },
  link: { color: colors.primary, fontWeight: '600', paddingVertical: 6 },
  step: { flexDirection: 'row', gap: 8, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  stepNo: { width: 20, color: colors.muted, fontWeight: '700' },
})
