import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, Polyline } from 'react-native-maps'
import { NO_GPS_MESSAGE } from '../api/localizeApiMessage'
import { getOrderDirections } from '../api/endpoints'
import { formatDistance, regionFor, routePoints } from '../features/navigation'
import { font } from '../theme/tokens'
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
        <Muted>Đang tính đường đi…</Muted>
      </Card>
    )
  }
  if (directions.isError) {
    return (
      <Card>
        {directions.error.message === NO_GPS_MESSAGE ? (
          <Muted>Chưa có vị trí của bạn — bật chia sẻ vị trí để xem đường đi.</Muted>
        ) : (
          <ErrorText>Không lấy được đường đi: {directions.error.message}</ErrorText>
        )}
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
        <Text style={local.big}>~{d.durationMinutes} phút</Text>
      </View>
      {d.fallback ? <Muted>Không tìm thấy đường bộ: ước tính theo đường thẳng.</Muted> : null}
      {region ? (
        <View style={local.mapBox}>
          <MapView style={StyleSheet.absoluteFill} initialRegion={region} scrollEnabled zoomEnabled pitchEnabled={false}>
            <Polyline coordinates={points} strokeColor={colors.primary} strokeWidth={4} />
            <Marker coordinate={points[0]} title="Bạn" pinColor={colors.primary} />
            <Marker coordinate={points[points.length - 1]} title="Khách hàng" pinColor={colors.danger} />
          </MapView>
        </View>
      ) : null}
      {steps.length > 0 ? (
        <Pressable onPress={() => setShowSteps((v) => !v)} accessibilityRole="button">
          <Text style={local.link}>{showSteps ? 'Ẩn chỉ đường' : `Xem chỉ đường (${steps.length} bước)`}</Text>
        </Pressable>
      ) : null}
      {showSteps
        ? steps.map((s, i) => (
            <View key={i} style={local.step}>
              <Text style={local.stepNo}>{i + 1}</Text>
              <Text style={{ flex: 1, color: colors.text, fontFamily: font.regular }}>{s.instruction}</Text>
              <Text style={{ color: colors.muted, fontFamily: font.regular }}>{formatDistance(s.distanceMeters)}</Text>
            </View>
          ))
        : null}
    </Card>
  )
}

const local = StyleSheet.create({
  summary: { flexDirection: 'row', justifyContent: 'space-between' },
  big: { fontSize: 18, fontFamily: font.bold, color: colors.text },
  mapBox: { height: 220, borderRadius: 12, overflow: 'hidden', marginVertical: 8 },
  link: { color: colors.primary, fontFamily: font.semibold, paddingVertical: 6 },
  step: { flexDirection: 'row', gap: 8, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  stepNo: { width: 20, color: colors.muted, fontFamily: font.bold },
})
