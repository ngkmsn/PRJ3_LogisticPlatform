import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import MapView, { Marker } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { getOrderTracking } from '../../../api/endpoints'
import { NO_GPS_MESSAGE } from '../../../api/localizeApiMessage'
import { Avatar } from '../../../components/Avatar'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorText, Loading, StatusBadge } from '../../../components/ui'
import { formatTime } from '../../../copy/vi'
import { color, font, radius, shadow, space } from '../../../theme/tokens'

/** "cập nhật vừa xong" / "cập nhật 5 phút trước", falling back to the clock time. */
function updatedText(ageMinutes: number | null | undefined, updatedAt: string): string {
  if (typeof ageMinutes !== 'number') return `Cập nhật lúc ${formatTime(updatedAt)}`
  if (ageMinutes < 1) return 'Cập nhật vừa xong'
  return `Cập nhật ${ageMinutes} phút trước`
}

export default function TrackDriver() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const insets = useSafeAreaInsets()
  const tracking = useQuery({ queryKey: ['tracking', id], queryFn: () => getOrderTracking(id), refetchInterval: 5_000 })

  if (tracking.isPending) return <Loading label="Đang tìm vị trí tài xế…" />
  if (tracking.isError) {
    if (tracking.error.message === NO_GPS_MESSAGE) {
      return (
        <EmptyState
          icon="location-outline"
          title={NO_GPS_MESSAGE}
          message="Bản đồ sẽ tự cập nhật ngay khi tài xế bật chia sẻ vị trí."
        />
      )
    }
    return (
      <View style={{ padding: space.lg }}>
        <ErrorText>{tracking.error.message}</ErrorText>
      </View>
    )
  }

  const t = tracking.data
  const driverName = t.driverName || 'Tài xế của bạn'
  const region = { latitude: t.latitude, longitude: t.longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 }

  return (
    <View style={{ flex: 1 }}>
      <MapView style={StyleSheet.absoluteFill} region={region}>
        <Marker coordinate={{ latitude: t.latitude, longitude: t.longitude }} title={driverName} description={`#${t.orderNumber}`} />
      </MapView>
      <View style={[local.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={local.handle} />
        <View style={local.driverRow}>
          <Avatar name={driverName} size={48} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={local.name} numberOfLines={1}>
              {driverName}
            </Text>
            <Text style={local.muted}>#{t.orderNumber}</Text>
          </View>
          <StatusBadge status={t.orderStatus} kind="order" />
        </View>
        <View style={local.updated}>
          <Ionicons name="time-outline" size={16} color={color.muted} />
          <Text style={local.muted}>{updatedText(t.locationAgeMinutes, t.updatedAt)}</Text>
        </View>
        {t.stale ? (
          <View style={local.warning}>
            <Ionicons name="warning-outline" size={18} color={color.warning} />
            <Text style={local.warningText}>Vị trí tài xế có thể đã cũ, chưa được cập nhật gần đây.</Text>
          </View>
        ) : null}
      </View>
    </View>
  )
}

const local = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: color.card,
    borderTopLeftRadius: radius.lg + 6,
    borderTopRightRadius: radius.lg + 6,
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    gap: space.md,
    ...shadow.card,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: color.border },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  name: { fontSize: 17, fontFamily: font.bold, color: color.text },
  muted: { fontSize: 13, fontFamily: font.regular, color: color.muted },
  updated: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: color.warningSoft,
    padding: space.md,
    borderRadius: radius.sm,
  },
  warningText: { flex: 1, fontSize: 13, fontFamily: font.medium, color: color.warning },
})
