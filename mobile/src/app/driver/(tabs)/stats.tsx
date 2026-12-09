import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { listAllDriverOrders } from '../../../api/endpoints'
import { DailyBars } from '../../../components/DailyBars'
import { Card, colors, ErrorText, formatMoney, Loading, Muted, Screen, styles } from '../../../components/ui'
import { computeDriverStats } from '../../../features/driverStats'

export default function DriverStatsScreen() {
  const orders = useQuery({ queryKey: ['driver-orders', 'all'], queryFn: listAllDriverOrders })
  const stats = useMemo(() => (orders.data ? computeDriverStats(orders.data) : null), [orders.data])

  if (orders.isPending) return <Loading />
  if (orders.isError || !stats) {
    return (
      <Screen>
        <ErrorText>{orders.error?.message ?? 'Could not load your deliveries.'}</ErrorText>
      </Screen>
    )
  }

  const { today, week, allTime } = stats
  return (
    <Screen refreshing={orders.isRefetching} onRefresh={() => void orders.refetch()}>
      <Card>
        <Text style={styles.title}>Today</Text>
        <View style={local.tiles}>
          <Tile value={String(today.delivered)} label="Delivered" />
          <Tile value={String(today.failed)} label="Failed" />
          <Tile value={formatMoney(today.collected)} label="Cash collected" />
        </View>
      </Card>

      <Card>
        <Text style={styles.title}>Last 7 days</Text>
        <View style={local.tiles}>
          <Tile value={String(week.delivered)} label="Delivered" />
          <Tile value={week.successRate === null ? '—' : `${Math.round(week.successRate * 100)}%`} label="Success rate" />
          <Tile value={week.avgDeliveryMinutes === null ? '—' : `${week.avgDeliveryMinutes} min`} label="Pickup → door" />
        </View>
        <DailyBars days={stats.days} />
      </Card>

      <Card>
        <Text style={styles.title}>All time</Text>
        <Muted>
          {allTime.delivered} delivered · {allTime.failed} failed
        </Muted>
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
  tiles: { flexDirection: 'row', gap: 8, marginVertical: 8 },
  tile: { flex: 1, backgroundColor: colors.bg, borderRadius: 10, padding: 10 },
  value: { fontSize: 20, fontWeight: '700', color: colors.text },
  label: { fontSize: 12, color: colors.muted, marginTop: 2 },
})
