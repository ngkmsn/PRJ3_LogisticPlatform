import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { findDriverOrder, runDriverAction, type DriverAction } from '../../../api/endpoints'
import { EmptyState } from '../../../components/EmptyState'
import { RouteMap } from '../../../components/RouteMap'
import { Sheet } from '../../../components/Sheet'
import { Button, Card, ErrorText, Field, Loading, Muted, Row, Screen, StatusBadge } from '../../../components/ui'
import { FAILURE_REASONS, formatMoney } from '../../../copy/vi'
import { confirmDelivered } from '../../../features/confirmDelivered'
import { mapsUrl, navigationTarget, showsRoute } from '../../../features/navigation'
import { canReportFailure, driverActionBody, nextDriverAction } from '../../../features/rules'
import { color, font, shadow, space } from '../../../theme/tokens'
import { usePullRefresh } from '../../../features/usePullRefresh'

export default function DriverOrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const orders = useQuery({ queryKey: ['driver-orders', 'detail', id], queryFn: () => findDriverOrder(id), refetchInterval: 10_000 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [failing, setFailing] = useState(false)
  const pull = usePullRefresh(() => orders.refetch())

  if (orders.isPending) return <Loading />
  if (orders.isError) {
    return (
      <Screen onRefresh={() => orders.refetch()}>
        <ErrorText>{orders.error.message}</ErrorText>
      </Screen>
    )
  }

  const order = orders.data
  if (!order) {
    return <EmptyState icon="swap-horizontal-outline" title="Đơn này không còn được giao cho bạn" />
  }

  const next = nextDriverAction(order.status)
  const canFail = canReportFailure(order.status)
  const target = navigationTarget(order)

  async function run(action: DriverAction, failureReason?: string) {
    setBusy(true)
    setError(null)
    try {
      await runDriverAction(id, action, driverActionBody(action, notes, failureReason))
      setNotes('')
      setFailing(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thực hiện được thao tác')
    } finally {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['driver-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['driver-deliveries'] }),
      ])
      setBusy(false)
    }
  }

  return (
    <View style={local.root}>
      <ScrollView
        style={local.root}
        contentContainerStyle={local.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={color.primary} />
        }
      >
        <Card>
          <View style={local.top}>
            <Text style={local.number}>#{order.orderNumber}</Text>
            <StatusBadge status={order.status} kind="assignment" />
          </View>
          <Text style={local.amount}>Thu {formatMoney(order.totalAmount)}</Text>
        </Card>

        <Card>
          <Text style={local.group}>Người nhận</Text>
          <Row label="Họ tên" value={order.recipientName} />
          <Row label="Số điện thoại" value={order.recipientPhone} />
          {order.pickupAddress ? <Row label="Điểm lấy hàng" value={order.pickupAddress} /> : null}
          <Row label="Giao đến" value={order.deliveryAddress} />
          {order.notes ? <Row label="Ghi chú" value={order.notes} /> : null}
        </Card>

        {showsRoute(order.status) ? <RouteMap orderId={order.orderId} /> : null}

        {target ? (
          <Button
            title={target.kind === 'pickup' ? 'Dẫn đường đến điểm lấy hàng' : 'Dẫn đường đến khách'}
            icon="navigate-outline"
            variant="secondary"
            onPress={() => void Linking.openURL(mapsUrl(target.address, Platform.OS))}
          />
        ) : null}
        <Button
          title={`Gọi ${order.recipientName}`}
          icon="call-outline"
          variant="secondary"
          onPress={() => void Linking.openURL(`tel:${order.recipientPhone}`)}
        />

        {next || canFail ? (
          <Field label="Ghi chú cho bước này (không bắt buộc)" value={notes} onChangeText={setNotes} />
        ) : (
          <Muted>Chuyến giao này đã kết thúc.</Muted>
        )}

        <ErrorText>{failing ? null : error}</ErrorText>
      </ScrollView>

      {next || canFail ? (
        <View style={[local.footer, { paddingBottom: insets.bottom + space.md }]}>
          {canFail ? (
            <View style={local.footerSide}>
              <Button title="Giao thất bại" variant="danger" disabled={busy} onPress={() => setFailing(true)} />
            </View>
          ) : null}
          {next ? (
            <View style={local.footerMain}>
              <Button title={next.label} loading={busy && !failing} disabled={busy} onPress={() => (next.action === 'deliver' ? confirmDelivered(order.orderNumber, () => void run(next.action)) : void run(next.action))} />
            </View>
          ) : null}
        </View>
      ) : null}

      <Sheet visible={failing} onClose={() => !busy && setFailing(false)} title="Vì sao giao không thành công?">
        <Field label="Ghi chú (không bắt buộc)" value={notes} onChangeText={setNotes} />
        {FAILURE_REASONS.map((r) => (
          <Button key={r.code} title={r.label} variant="secondary" disabled={busy} onPress={() => void run('fail', r.code)} />
        ))}
        <ErrorText>{failing ? error : null}</ErrorText>
        <Button title="Quay lại" variant="ghost" disabled={busy} onPress={() => setFailing(false)} />
      </Sheet>
    </View>
  )
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  top: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  number: { flexShrink: 1, fontSize: 18, fontFamily: font.bold, color: color.text },
  amount: { fontSize: 15, fontFamily: font.semibold, color: color.muted },
  group: { fontSize: 13, fontFamily: font.semibold, color: color.muted },
  footer: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    backgroundColor: color.card,
    ...shadow.card,
  },
  footerSide: { flex: 1 },
  footerMain: { flex: 1.4 },
})
