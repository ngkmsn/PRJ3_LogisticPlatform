import { useInfiniteQuery, useQueries } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { listDriverOrders, listMyDeliveries } from '../../../api/endpoints'
import type { AssignmentStatus, DeliveryOutcome, DriverDeliveryDto } from '../../../api/types'
import { FilterChips, type ChipOption } from '../../../components/FilterChips'
import { nextPageParam, PagedList } from '../../../components/PagedList'
import { Card, StatusBadge } from '../../../components/ui'
import { failureReasonLabel, formatMoney, formatTime } from '../../../copy/vi'
import { color, font, space } from '../../../theme/tokens'

const PAGE_SIZE = 20

const FILTERS: ChipOption<DeliveryOutcome>[] = [
  { label: 'Tất cả' },
  { value: 'DELIVERED', label: 'Đã giao' },
  { value: 'FAILED', label: 'Thất bại' },
]

/**
 * Assignment lists that can still hold a failed order for this driver: the active ones (same query
 * keys as the "Chuyến" tab, for a failed order handed back to them) and FAILED (not yet reassigned).
 */
const STILL_MINE: AssignmentStatus[] = ['IN_TRANSIT', 'PICKED_UP', 'ASSIGNED', 'FAILED']

export default function DriverHistory() {
  const [outcome, setOutcome] = useState<DeliveryOutcome | undefined>(undefined)

  const deliveries = useInfiniteQuery({
    queryKey: ['driver-deliveries', 'list', outcome ?? 'ALL'],
    queryFn: ({ pageParam }) => listMyDeliveries(pageParam, PAGE_SIZE, outcome),
    initialPageParam: 0,
    getNextPageParam: nextPageParam,
  })

  // Spec §6: a row opens the order only while it is still this driver's. A delivered order stays
  // with the driver; a failed one does until the dispatcher reassigns it to someone else.
  const mine = useQueries({
    queries: STILL_MINE.map((status) => ({
      queryKey: ['driver-orders', status === 'FAILED' ? 'failed' : 'active', status],
      queryFn: () => listDriverOrders(0, 50, status),
    })),
  })
  const stillMine = new Set(mine.flatMap((q) => q.data?.content.map((o) => o.orderId) ?? []))

  return (
    <View style={{ flex: 1 }}>
      <FilterChips options={FILTERS} value={outcome} onChange={setOutcome} />
      <PagedList
        query={deliveries}
        // One order can finish more than once (failed, then delivered on a later try).
        keyExtractor={(d) => `${d.orderId}-${d.outcome}-${d.finishedAt}`}
        renderItem={(d) => <DeliveryCard delivery={d} openable={d.outcome === 'DELIVERED' || stillMine.has(d.orderId)} />}
        noun="lần giao"
        nounPlural="lần giao"
        emptyIcon="time-outline"
        emptyText={
          outcome === 'DELIVERED'
            ? 'Chưa có đơn nào giao thành công'
            : outcome === 'FAILED'
              ? 'Chưa có lần giao thất bại nào'
              : 'Bạn chưa hoàn thành chuyến nào'
        }
      />
    </View>
  )
}

function DeliveryCard({ delivery: d, openable }: { delivery: DriverDeliveryDto; openable: boolean }) {
  const failed = d.outcome === 'FAILED'
  const reason = failed ? failureReasonLabel(d.failureReason) : ''
  return (
    <Card onPress={openable ? () => router.push(`/driver/order/${d.orderId}`) : undefined}>
      <View style={local.top}>
        <Text style={local.number}>#{d.orderNumber}</Text>
        <StatusBadge status={d.outcome} kind="assignment" />
      </View>
      <Text style={local.to} numberOfLines={2}>
        → {d.deliveryAddress}
      </Text>
      <Text style={local.meta} numberOfLines={1}>
        {formatTime(d.finishedAt)} · {formatMoney(d.totalAmount)}
      </Text>
      {failed && (reason || d.failureNotes) ? (
        <Text style={local.reason} numberOfLines={2}>
          {[reason, d.failureNotes].filter(Boolean).join(' · ')}
        </Text>
      ) : null}
    </Card>
  )
}

const local = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  number: { flexShrink: 1, fontSize: 13, fontFamily: font.medium, color: color.muted },
  to: { fontSize: 15, fontFamily: font.semibold, color: color.text },
  meta: { fontSize: 13, fontFamily: font.regular, color: '#4A5263' },
  reason: { fontSize: 13, fontFamily: font.medium, color: color.danger },
})
