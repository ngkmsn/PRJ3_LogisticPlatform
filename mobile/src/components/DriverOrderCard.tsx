import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import type { DriverOrderDto } from '../api/types'
import { formatMoney } from '../copy/vi'
import { navigationTarget } from '../features/navigation'
import { color, font, space } from '../theme/tokens'
import { Card, StatusBadge } from './ui'

/** Where the driver heads for this order: "Lấy tại …" before pickup, "→ …" after. */
export function targetLine(order: DriverOrderDto): string {
  const target = navigationTarget(order)
  if (!target) return `→ ${order.deliveryAddress}`
  return target.kind === 'pickup' ? `Lấy tại ${target.address}` : `→ ${target.address}`
}

/** Compact card for the driver's other active orders under "Làm tiếp". */
export function DriverOrderCard({ order }: { order: DriverOrderDto }) {
  return (
    <Card onPress={() => router.push(`/driver/order/${order.orderId}`)}>
      <View style={local.top}>
        <Text style={local.number}>#{order.orderNumber}</Text>
        <StatusBadge status={order.status} kind="assignment" />
      </View>
      <Text style={local.to} numberOfLines={2}>
        {targetLine(order)}
      </Text>
      <Text style={local.meta} numberOfLines={1}>
        {order.recipientName} · Thu {formatMoney(order.totalAmount)}
      </Text>
    </Card>
  )
}

const local = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  number: { flexShrink: 1, fontSize: 13, fontFamily: font.medium, color: color.muted },
  to: { fontSize: 15, fontFamily: font.semibold, color: color.text },
  meta: { fontSize: 13, fontFamily: font.regular, color: '#4A5263' },
})
