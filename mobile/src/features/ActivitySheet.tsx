import { useQueries } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { getOrderHistory } from '../api/endpoints'
import type { OrderDto } from '../api/types'
import { EmptyState } from '../components/EmptyState'
import { Sheet } from '../components/Sheet'
import { Skeleton } from '../components/Skeleton'
import { ErrorText } from '../components/ui'
import { color, font, space } from '../theme/tokens'
import { recentActivity } from './orderTimeline'

/** Orders whose history feeds the bell: one history call each, only while the sheet is open. */
export const ACTIVITY_ORDERS = 5
export const ACTIVITY_LIMIT = 10

/** Bell feed: the latest status changes across the customer's most recent orders. */
export function ActivitySheet({ visible, onClose, orders }: { visible: boolean; onClose: () => void; orders: OrderDto[] }) {
  const recent = orders.slice(0, ACTIVITY_ORDERS)
  const histories = useQueries({
    queries: recent.map((o) => ({
      queryKey: ['order', o.id, 'history'],
      queryFn: () => getOrderHistory(o.id),
      enabled: visible,
      staleTime: 15_000,
    })),
  })

  const pending = histories.some((h) => h.isPending)
  const failed = histories.find((h) => h.isError)
  const items = recentActivity(
    recent.map((o, i) => ({ orderId: o.id, orderNumber: o.orderNumber, history: histories[i]?.data ?? [] })),
    ACTIVITY_LIMIT,
  )

  return (
    <Sheet visible={visible} onClose={onClose} title="Hoạt động gần đây">
      {pending && items.length === 0 ? (
        <View style={local.skeleton}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width="100%" height={44} radius={12} />
          ))}
        </View>
      ) : failed && items.length === 0 ? (
        <ErrorText>{failed.error?.message}</ErrorText>
      ) : items.length === 0 ? (
        <EmptyState icon="notifications-outline" title="Chưa có hoạt động nào" />
      ) : (
        <ScrollView style={local.list}>
          {items.map((item) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              onPress={() => {
                onClose()
                router.push(`/customer/order/${item.orderId}`)
              }}
              style={({ pressed }) => [local.row, pressed && { opacity: 0.6 }]}
            >
              <View style={local.dot} />
              <Text style={local.text} numberOfLines={1}>
                <Text style={local.number}>#{item.orderNumber}</Text> · {item.label}
              </Text>
              <Text style={local.time}>{item.time}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </Sheet>
  )
}

const local = StyleSheet.create({
  skeleton: { gap: space.sm },
  list: { maxHeight: 420 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.border,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.primary },
  text: { flex: 1, fontSize: 14, fontFamily: font.regular, color: color.text },
  number: { fontFamily: font.semibold },
  time: { fontSize: 12, fontFamily: font.regular, color: color.muted },
})
