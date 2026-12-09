import { useInfiniteQuery } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { listMyOrders } from '../../../api/endpoints'
import type { OrderStatus } from '../../../api/types'
import { FilterChips, type ChipOption } from '../../../components/FilterChips'
import { OrderCard } from '../../../components/OrderCard'
import { nextPageParam, PagedList } from '../../../components/PagedList'
import { statusLabel } from '../../../copy/vi'

const PAGE_SIZE = 10

const FILTERS: ChipOption<OrderStatus>[] = [
  { label: 'All' },
  { value: 'PENDING', label: statusLabel('PENDING', 'order') },
  { value: 'CONFIRMED', label: statusLabel('CONFIRMED', 'order') },
  { value: 'ASSIGNED', label: statusLabel('ASSIGNED', 'order') },
  { value: 'PICKED_UP', label: statusLabel('PICKED_UP', 'order') },
  { value: 'IN_TRANSIT', label: statusLabel('IN_TRANSIT', 'order') },
  { value: 'DELIVERED', label: statusLabel('DELIVERED', 'order') },
  { value: 'CANCELLED', label: statusLabel('CANCELLED', 'order') },
]

export default function CustomerOrderList() {
  // The filter lives in the URL so the home tiles can open this tab pre-filtered.
  const params = useLocalSearchParams<{ status?: string }>()
  const status = FILTERS.find((f) => f.value && f.value === params.status)?.value

  const orders = useInfiniteQuery({
    queryKey: ['my-orders', 'list', status ?? 'ALL'],
    queryFn: ({ pageParam }) => listMyOrders(pageParam, PAGE_SIZE, status),
    initialPageParam: 0,
    getNextPageParam: nextPageParam,
  })

  return (
    <View style={{ flex: 1 }}>
      <FilterChips options={FILTERS} value={status} onChange={(v) => router.setParams({ status: v ?? '' })} />
      <PagedList
        query={orders}
        keyExtractor={(o) => o.id}
        renderItem={(o) => <OrderCard order={o} />}
        noun="order"
        emptyText={status ? 'No orders with this status.' : 'You have no orders yet.'}
      />
    </View>
  )
}
