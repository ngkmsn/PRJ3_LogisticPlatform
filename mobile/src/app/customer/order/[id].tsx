import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'
import { cancelOrder, getOrder, getOrderHistory } from '../../../api/endpoints'
import { Skeleton } from '../../../components/Skeleton'
import { Timeline } from '../../../components/Timeline'
import { Button, Card, ErrorText, formatDateTime, formatMoney, Loading, Row, Screen } from '../../../components/ui'
import { statusLabel } from '../../../copy/vi'
import { buildTimeline, isRedelivering } from '../../../features/orderTimeline'
import { canCancel, canTrack } from '../../../features/rules'
import { color, font, space } from '../../../theme/tokens'

export default function CustomerOrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)

  // Delivery progress comes from the driver, so keep the status fresh while the order is open.
  const order = useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id), refetchInterval: 10_000 })
  const history = useQuery({ queryKey: ['order', id, 'history'], queryFn: () => getOrderHistory(id), refetchInterval: 10_000 })

  function confirmCancel() {
    Alert.alert('Hủy đơn này?', 'Yêu cầu giao hàng sẽ bị hủy và không thể khôi phục.', [
      { text: 'Giữ đơn', style: 'cancel' },
      {
        text: 'Hủy đơn',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true)
          setError(null)
          try {
            await cancelOrder(id, 'Khách hủy đơn trên ứng dụng')
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['order', id] }),
              queryClient.invalidateQueries({ queryKey: ['my-orders'] }),
            ])
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Không hủy được đơn hàng')
          } finally {
            setCancelling(false)
          }
        },
      },
    ])
  }

  if (order.isPending) return <Loading />
  if (order.isError) {
    return (
      <Screen>
        <ErrorText>{order.error.message}</ErrorText>
      </Screen>
    )
  }

  const o = order.data
  const rows = history.data ?? []
  const redelivering = isRedelivering(rows)

  return (
    <Screen
      refreshing={order.isRefetching || history.isRefetching}
      onRefresh={() => {
        void order.refetch()
        void history.refetch()
      }}
    >
      <Card>
        <Text style={local.number}>#{o.orderNumber}</Text>
        <Text style={[local.status, o.status === 'CANCELLED' && { color: color.muted }]}>
          {statusLabel(o.status, 'order', { redelivering })}
        </Text>
        <Text style={local.muted}>Tạo lúc {formatDateTime(o.createdAt)}</Text>
      </Card>

      {canTrack(o.status) && (
        <Button title="Theo dõi tài xế" icon="navigate-outline" onPress={() => router.push(`/customer/track/${o.id}`)} />
      )}

      <Card>
        <Text style={local.group}>Hành trình đơn hàng</Text>
        {history.isError && rows.length === 0 ? <ErrorText>{history.error.message}</ErrorText> : null}
        {history.isPending ? (
          <View style={{ gap: space.md }}>
            <Skeleton width="70%" height={16} />
            <Skeleton width="55%" height={16} />
            <Skeleton width="60%" height={16} />
          </View>
        ) : (
          <Timeline items={buildTimeline(rows, o.status)} />
        )}
      </Card>

      <Card>
        <Text style={local.group}>Người nhận</Text>
        <Row label="Họ tên" value={o.recipientName} />
        <Row label="Số điện thoại" value={o.recipientPhone} />
        <Row label="Địa chỉ" value={o.deliveryAddress} />
        {o.notes ? <Row label="Ghi chú" value={o.notes} /> : null}
      </Card>

      <Card>
        <Text style={local.group}>Hàng hóa</Text>
        {o.items.map((item) => (
          <Row key={item.id} label={`${item.quantity} × ${item.productName}`} value={formatMoney(item.totalPrice)} />
        ))}
        <View style={local.divider} />
        <View style={local.totalRow}>
          <Text style={local.totalLabel}>Tổng tiền</Text>
          <Text style={local.total}>{formatMoney(o.totalAmount)}</Text>
        </View>
      </Card>

      <ErrorText>{error}</ErrorText>
      {canCancel(o.status) ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hủy đơn"
          disabled={cancelling}
          onPress={confirmCancel}
          style={({ pressed }) => [local.cancel, (pressed || cancelling) && { opacity: 0.5 }]}
        >
          <Text style={local.cancelText}>{cancelling ? 'Đang hủy…' : 'Hủy đơn'}</Text>
        </Pressable>
      ) : null}
    </Screen>
  )
}

const local = StyleSheet.create({
  number: { fontSize: 14, fontFamily: font.medium, color: color.muted },
  status: { fontSize: 24, fontFamily: font.bold, color: color.text },
  muted: { fontSize: 13, fontFamily: font.regular, color: color.muted },
  group: { fontSize: 15, fontFamily: font.bold, color: color.text, marginBottom: space.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: color.border, marginVertical: space.xs },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 15, fontFamily: font.semibold, color: color.text },
  total: { fontSize: 18, fontFamily: font.bold, color: color.primary },
  cancel: { alignItems: 'center', paddingVertical: space.md },
  cancelText: { fontSize: 15, fontFamily: font.semibold, color: color.danger },
})
