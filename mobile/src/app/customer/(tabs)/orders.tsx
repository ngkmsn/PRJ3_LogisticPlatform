import { useInfiniteQuery } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { listMyOrders } from '../../../api/endpoints'
import type { OrderStatus } from '../../../api/types'
import { FilterChips, type ChipOption } from '../../../components/FilterChips'
import { OrderCard } from '../../../components/OrderCard'
import { nextPageParam, PagedList } from '../../../components/PagedList'

const PAGE_SIZE = 10

const FILTERS: ChipOption<OrderStatus>[] = [
  { label: 'Tất cả' },
  { value: 'PENDING', label: 'Đang tìm tài xế' },
  { value: 'ASSIGNED', label: 'Đã có tài xế' },
  { value: 'PICKED_UP', label: 'Đã lấy hàng' },
  { value: 'IN_TRANSIT', label: 'Đang giao' },
  { value: 'DELIVERED', label: 'Đã giao' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

export default function CustomerOrderList() {
  // The filter lives in the URL so other screens can open this tab pre-filtered.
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
        noun="đơn"
        nounPlural="đơn"
        emptyIcon="cube-outline"
        emptyText={status ? 'Không có đơn nào ở trạng thái này' : 'Bạn chưa có đơn hàng nào'}
        emptyAction={status ? undefined : { label: 'Tạo đơn đầu tiên', onPress: () => router.push('/customer/new') }}
      />
    </View>
  )
}
