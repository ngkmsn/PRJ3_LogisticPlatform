import Ionicons from '@expo/vector-icons/Ionicons'
import { useQueries, useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { getOrderTracking, listMyOrders } from '../../../api/endpoints'
import { useAuth } from '../../../auth/AuthContext'
import { EmptyState } from '../../../components/EmptyState'
import { GradientHeader } from '../../../components/GradientHeader'
import { OrderCard } from '../../../components/OrderCard'
import { SkeletonList } from '../../../components/Skeleton'
import { Button, ErrorText, SectionTitle } from '../../../components/ui'
import { ActivitySheet } from '../../../features/ActivitySheet'
import { driverLine, hasDriver, ongoingOrders } from '../../../features/customerHome'
import { color, font, radius, shadow, space } from '../../../theme/tokens'
import { usePullRefresh } from '../../../features/usePullRefresh'

/** One list call feeds both "Đơn đang giao" (filtered) and the bell (its 5 newest orders). */
const RECENT_SIZE = 20

export default function CustomerHome() {
  const { user } = useAuth()
  const [address, setAddress] = useState('')
  const [bellOpen, setBellOpen] = useState(false)

  const recent = useQuery({
    queryKey: ['my-orders', 'recent', RECENT_SIZE],
    queryFn: () => listMyOrders(0, RECENT_SIZE),
    refetchInterval: 15_000,
  })
  const orders = recent.data?.content ?? []
  const ongoing = ongoingOrders(orders)

  // Driver names for at most 3 cards; with no name yet (no GPS fix, tracking error) the line reads "Đã có tài xế".
  const withDriver = ongoing.filter((o) => hasDriver(o.status))
  const tracking = useQueries({
    queries: withDriver.map((o) => ({
      queryKey: ['tracking', o.id],
      queryFn: () => getOrderTracking(o.id),
      refetchInterval: 30_000,
      retry: false,
    })),
  })
  const driverNames = new Map(withDriver.map((o, i) => [o.id, tracking[i]?.data?.driverName ?? null]))

  const pull = usePullRefresh(() => Promise.all([recent.refetch(), ...tracking.map((t) => t.refetch())]))

  function startOrder() {
    const value = address.trim()
    router.push(value ? { pathname: '/customer/new', params: { address: value } } : '/customer/new')
    setAddress('')
  }

  return (
    <View style={local.root}>
      <ScrollView
        contentContainerStyle={local.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={color.primary} />
        }
      >
        <GradientHeader style={local.header}>
          <View style={local.headerRow}>
            <View style={{ flexShrink: 1 }}>
              <Text style={local.hi}>Xin chào 👋</Text>
              <Text style={local.name} numberOfLines={1}>
                {user?.username}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hoạt động gần đây"
              hitSlop={8}
              onPress={() => setBellOpen(true)}
              style={({ pressed }) => [local.bell, pressed && { opacity: 0.7 }]}
            >
              <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </GradientHeader>

        <View style={local.send}>
          <Text style={local.sendLabel}>GỬI HÀNG NGAY</Text>
          <View style={local.addressRow}>
            <View style={local.dot} />
            <TextInput
              accessibilityLabel="Giao đến đâu?"
              placeholder="Giao đến đâu?"
              placeholderTextColor="#9AA2B1"
              value={address}
              onChangeText={setAddress}
              onSubmitEditing={startOrder}
              returnKeyType="next"
              style={local.addressInput}
            />
          </View>
          <Button title="Tạo đơn giao hàng" icon="add-circle-outline" onPress={startOrder} />
        </View>

        <View style={local.section}>
          <SectionTitle title="Đơn đang giao" action={{ label: 'Xem tất cả', onPress: () => router.navigate('/customer/orders') }} />
          {recent.isPending ? (
            <View style={{ marginHorizontal: -space.lg }}>
              <SkeletonList count={2} />
            </View>
          ) : recent.isError ? (
            <ErrorText>{recent.error.message}</ErrorText>
          ) : ongoing.length === 0 ? (
            <EmptyState
              icon="cube-outline"
              title="Chưa có đơn nào đang giao"
              message="Nhập địa chỉ nhận ở trên để gửi hàng ngay."
            />
          ) : (
            ongoing.map((o) => (
              <OrderCard key={o.id} order={o} variant="home" driver={driverLine(o.status, driverNames.get(o.id))} />
            ))
          )}
        </View>
      </ScrollView>

      <ActivitySheet visible={bellOpen} onClose={() => setBellOpen(false)} orders={orders} />
    </View>
  )
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  content: { paddingBottom: 40 },
  header: { paddingBottom: 64 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  hi: { color: '#C9DAFF', fontSize: 14, fontFamily: font.medium },
  name: { color: '#FFFFFF', fontSize: 22, fontFamily: font.bold, marginTop: 2 },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  send: {
    marginTop: -48,
    marginHorizontal: space.lg,
    backgroundColor: color.card,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    ...shadow.card,
  },
  sendLabel: { fontSize: 12, fontFamily: font.semibold, color: color.muted, letterSpacing: 0.3 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    height: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: color.bg,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.danger },
  addressInput: { flex: 1, height: '100%', fontSize: 15, fontFamily: font.regular, color: color.text },
  section: { paddingHorizontal: space.lg, gap: space.md },
})
