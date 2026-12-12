import { useQuery } from '@tanstack/react-query'
import { StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, Polyline } from 'react-native-maps'
import { getOrderDirections } from '../api/endpoints'
import { formatDistance, regionFor, routePoints } from '../features/navigation'
import { color, font, radius, space } from '../theme/tokens'

const HEIGHT = 120

/**
 * Small, non-interactive route preview for the "Làm tiếp" card, with an "x km · y phút" chip.
 * Shares the directions query (key and refresh) with RouteMap on the order detail screen.
 */
export function MiniRouteMap({ orderId }: { orderId: string }) {
  const directions = useQuery({
    queryKey: ['driver-directions', orderId],
    queryFn: () => getOrderDirections(orderId),
    refetchInterval: 60_000,
  })

  const d = directions.data
  const points = d ? routePoints(d.geometry) : []
  const region = regionFor(points)
  // New route (e.g. after a refetch from a new position) remounts the map so it recentres.
  const routeKey = points.length ? `${points[0].latitude},${points[0].longitude}:${points.length}:${points[points.length - 1].latitude},${points[points.length - 1].longitude}` : 'none'

  return (
    <View style={local.box}>
      {region ? (
        <MapView
          key={routeKey}
          style={StyleSheet.absoluteFill}
          initialRegion={region}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          toolbarEnabled={false}
          pointerEvents="none"
        >
          <Polyline coordinates={points} strokeColor={color.primary} strokeWidth={4} />
          <Marker coordinate={points[0]} pinColor={color.primary} />
          <Marker coordinate={points[points.length - 1]} pinColor={color.danger} />
        </MapView>
      ) : (
        <Text style={local.placeholder}>
          {directions.isPending ? 'Đang tính đường đi…' : 'Chưa có đường đi'}
        </Text>
      )}
      {d ? (
        <View style={local.chip}>
          <Text style={local.chipText}>
            {formatDistance(d.distanceMeters)} · {d.durationMinutes} phút
          </Text>
        </View>
      ) : null}
    </View>
  )
}

const local = StyleSheet.create({
  box: { height: HEIGHT, backgroundColor: '#E8EDF3', alignItems: 'center', justifyContent: 'center' },
  placeholder: { color: color.muted, fontSize: 13, fontFamily: font.regular },
  chip: {
    position: 'absolute',
    right: space.sm + 2,
    bottom: space.sm,
    backgroundColor: color.card,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
  },
  chipText: { fontSize: 12, fontFamily: font.bold, color: color.text },
})
