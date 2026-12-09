import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import type { OrderDto } from '../api/types'
import { formatMoney, formatTime } from '../copy/vi'
import { color, font, space } from '../theme/tokens'
import { ProgressBar } from './ProgressBar'
import { orderProgress } from './progress'
import { Card, StatusBadge } from './ui'

/**
 * Customer order card. The home variant ("Đơn đang giao") adds a progress bar and the driver line;
 * the list variant shows recipient, total and creation time.
 */
export function OrderCard({
  order,
  variant = 'list',
  driver,
  redelivering,
}: {
  order: OrderDto
  variant?: 'home' | 'list'
  /** Home only: `{ name }` for a known driver, `{ text }` for a plain status line, null for nothing. */
  driver?: { name: string } | { text: string } | null
  redelivering?: boolean
}) {
  return (
    <Card onPress={() => router.push(`/customer/order/${order.id}`)}>
      <View style={local.top}>
        <Text style={local.number}>#{order.orderNumber}</Text>
        <StatusBadge status={order.status} kind="order" redelivering={redelivering} />
      </View>
      <Text style={local.to} numberOfLines={2}>
        → {order.deliveryAddress}
      </Text>
      {variant === 'home' ? (
        <>
          <ProgressBar value={orderProgress(order.status)} />
          {driver ? (
            <View style={local.driverRow}>
              <Ionicons name="bicycle-outline" size={16} color={color.muted} />
              {'name' in driver ? (
                <Text style={local.meta}>
                  Tài xế <Text style={local.driverName}>{driver.name}</Text>
                </Text>
              ) : (
                <Text style={local.meta}>{driver.text}</Text>
              )}
            </View>
          ) : null}
        </>
      ) : (
        <Text style={local.meta} numberOfLines={1}>
          {order.recipientName} · {formatMoney(order.totalAmount)} · {formatTime(order.createdAt)}
        </Text>
      )}
    </Card>
  )
}

const local = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  number: { flexShrink: 1, fontSize: 13, fontFamily: font.medium, color: color.muted },
  to: { fontSize: 15, fontFamily: font.semibold, color: color.text },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { fontSize: 13, fontFamily: font.regular, color: '#4A5263' },
  driverName: { fontFamily: font.bold, color: color.text },
})
