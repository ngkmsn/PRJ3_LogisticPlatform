import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { listAllMyDeliveries } from '../../../api/endpoints'
import { DailyBars } from '../../../components/DailyBars'
import { SkeletonList } from '../../../components/Skeleton'
import { Card, ErrorText, Screen } from '../../../components/ui'
import { formatMoney } from '../../../copy/vi'
import { computeDriverStats, localDayKey } from '../../../features/driverStats'
import { color, font, radius, space } from '../../../theme/tokens'

export default function DriverStatsScreen() {
  // Same query as the "Chuyến" header, so both show the same numbers.
  const deliveries = useQuery({ queryKey: ['driver-deliveries', 'all'], queryFn: listAllMyDeliveries, refetchInterval: 60_000 })
  const day = localDayKey(new Date())
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` only forces a recompute at midnight
  const stats = useMemo(() => (deliveries.data ? computeDriverStats(deliveries.data) : null), [deliveries.data, day])

  if (deliveries.isPending) return <SkeletonList count={3} />
  if (deliveries.isError || !stats) {
    return (
      <Screen onRefresh={() => void deliveries.refetch()}>
        <ErrorText>{deliveries.error?.message ?? 'Không tải được số liệu giao hàng.'}</ErrorText>
      </Screen>
    )
  }

  const { today, week, allTime } = stats
  return (
    <Screen refreshing={deliveries.isRefetching} onRefresh={() => void deliveries.refetch()}>
      <Card>
        <Text style={local.group}>Hôm nay</Text>
        <View style={local.tiles}>
          <Tile value={String(today.delivered)} label="Đã giao" />
          <Tile value={String(today.failed)} label="Thất bại" />
          <Tile value={formatMoney(today.collected)} label="Tiền thu hộ" />
        </View>
      </Card>

      <Card>
        <Text style={local.group}>7 ngày qua</Text>
        <View style={local.tiles}>
          <Tile value={String(week.delivered)} label="Đã giao" />
          <Tile value={week.successRate === null ? '—' : `${Math.round(week.successRate * 100)}%`} label="Tỷ lệ thành công" />
          <Tile value={week.avgDeliveryMinutes === null ? '—' : `${week.avgDeliveryMinutes} phút`} label="Lấy hàng → giao" />
        </View>
        <DailyBars days={stats.days} />
      </Card>

      <Card>
        <Text style={local.group}>Tổng cộng</Text>
        <Text style={local.total}>
          {allTime.delivered} đã giao · {allTime.failed} thất bại
        </Text>
      </Card>
    </Screen>
  )
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View style={local.tile}>
      <Text style={local.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={local.label}>{label}</Text>
    </View>
  )
}

const local = StyleSheet.create({
  group: { fontSize: 13, fontFamily: font.semibold, color: color.muted },
  tiles: { flexDirection: 'row', gap: space.sm, marginVertical: space.sm },
  tile: { flex: 1, backgroundColor: color.bg, borderRadius: radius.sm, padding: space.md - 2 },
  value: { fontSize: 20, fontFamily: font.bold, color: color.text },
  label: { fontSize: 12, fontFamily: font.regular, color: color.muted, marginTop: 2 },
  total: { fontSize: 15, fontFamily: font.semibold, color: color.text },
})
