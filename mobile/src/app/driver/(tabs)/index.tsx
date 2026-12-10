import Ionicons from '@expo/vector-icons/Ionicons'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native'
import { useAuth } from '../../../auth/AuthContext'
import { getMyDriverProfile, listAllMyDeliveries, listDriverOrders, runDriverAction, setMyAvailability } from '../../../api/endpoints'
import type { AssignmentStatus, DriverOrderDto } from '../../../api/types'
import { DriverOrderCard, targetLine } from '../../../components/DriverOrderCard'
import { EmptyState } from '../../../components/EmptyState'
import { GradientHeader } from '../../../components/GradientHeader'
import { confirmDelivered } from '../../../features/confirmDelivered'
import { MiniRouteMap } from '../../../components/MiniRouteMap'
import { SkeletonList } from '../../../components/Skeleton'
import type { IoniconName } from '../../../components/tabIcon'
import { ErrorText, StatusBadge } from '../../../components/ui'
import { formatMoney, formatShortMoney } from '../../../copy/vi'
import { mergeActiveOrders } from '../../../features/activeOrders'
import { computeDriverStats, localDayKey } from '../../../features/driverStats'
import { GPS_WAITING, useLocationSharing } from '../../../features/LocationSharing'
import { mapsUrl, navigationTarget, showsRoute } from '../../../features/navigation'
import { pickNextOrder } from '../../../features/nextOrder'
import { driverActionBody, nextDriverAction } from '../../../features/rules'
import { color, font, radius, shadow, space } from '../../../theme/tokens'
import { usePullRefresh } from '../../../features/usePullRefresh'

/** Statuses the driver still has to act on. Fetched per status so they never fall off a page. */
const ACTIVE: AssignmentStatus[] = ['IN_TRANSIT', 'PICKED_UP', 'ASSIGNED']

const pad = (n: number) => String(n).padStart(2, '0')

export default function DriverHome() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const location = useLocationSharing()
  const [availabilityError, setAvailabilityError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  const profile = useQuery({ queryKey: ['driver-profile'], queryFn: getMyDriverProfile })
  const deliveries = useQuery({ queryKey: ['driver-deliveries', 'all'], queryFn: listAllMyDeliveries, refetchInterval: 60_000 })
  const current = useQueries({
    queries: ACTIVE.map((status) => ({
      queryKey: ['driver-orders', 'active', status],
      queryFn: () => listDriverOrders(0, 50, status),
      refetchInterval: 10_000,
    })),
  })

  const pull = usePullRefresh(refresh)
  const onDuty = profile.data?.availability === 'AVAILABLE'
  const loading = current.some((q) => q.isPending)
  const failed = current.find((q) => q.isError)?.error
  // ACTIVE runs from the most advanced status down, so a duplicate keeps its newest status.
  const active = useMemo(() => mergeActiveOrders(current.map((q) => q.data?.content)), [current])
  const { next, rest } = useMemo(() => pickNextOrder(active), [active])
  // The day key re-runs the stats after midnight (the 60 s refetch re-renders this screen).
  const day = localDayKey(new Date())
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` only forces a recompute at midnight
  const today = useMemo(() => (deliveries.data ? computeDriverStats(deliveries.data).today : null), [deliveries.data, day])

  // Share GPS while on duty; attach the order being worked on so tracking follows it.
  const { sharing, start, stop, setActiveOrderId } = location
  const nextId = next?.orderId
  useEffect(() => {
    if (onDuty && !sharing) void start()
    if (!onDuty && sharing) stop()
  }, [onDuty, sharing, start, stop])
  useEffect(() => {
    setActiveOrderId(nextId)
  }, [nextId, setActiveOrderId])

  async function toggleDuty(value: boolean) {
    setUpdating(true)
    setAvailabilityError(null)
    try {
      await setMyAvailability(value ? 'AVAILABLE' : 'UNAVAILABLE')
      await queryClient.invalidateQueries({ queryKey: ['driver-profile'] })
    } catch (e) {
      setAvailabilityError(e instanceof Error ? e.message : 'Không đổi được trạng thái nhận đơn')
    } finally {
      setUpdating(false)
    }
  }

  function refresh() {
    return Promise.all([profile.refetch(), deliveries.refetch(), ...current.map((q) => q.refetch())])
  }

  const finishedToday = today ? today.delivered + today.failed : 0
  const successToday = today && finishedToday > 0 ? `${Math.round((today.delivered / finishedToday) * 100)}%` : '—'
  const sentAt = location.lastSentAt
  const locationLine = location.sharing
    ? `Đang chia sẻ vị trí${sentAt ? ` · gửi lúc ${pad(sentAt.getHours())}:${pad(sentAt.getMinutes())}` : ''}`
    : 'Chưa chia sẻ vị trí'

  return (
    <ScrollView
      style={local.root}
      contentContainerStyle={local.content}
      refreshControl={
        <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={color.primary} />
      }
    >
      <GradientHeader>
        <View style={local.headerRow}>
          <View style={{ flexShrink: 1 }}>
            <Text style={local.hi} numberOfLines={1}>
              Chào {profile.data?.fullName ?? user?.username ?? ''}
            </Text>
            <Text style={local.duty}>{profile.isPending ? 'Đang tải…' : onDuty ? 'Đang nhận đơn' : 'Đang nghỉ'}</Text>
          </View>
          <Switch
            accessibilityLabel="Đang nhận đơn"
            value={onDuty}
            disabled={updating || !profile.data}
            onValueChange={toggleDuty}
            trackColor={{ true: color.success, false: 'rgba(255,255,255,0.3)' }}
            thumbColor="#FFFFFF"
            ios_backgroundColor="rgba(255,255,255,0.3)"
          />
        </View>
        <View style={local.tiles}>
          <HeaderTile value={today ? String(today.delivered) : '—'} label="Đơn hôm nay" />
          <HeaderTile value={today ? formatShortMoney(today.collected) : '—'} label="Thu hộ" />
          <HeaderTile value={successToday} label="Thành công" />
        </View>
        {deliveries.isError ? <Text style={local.statsNote}>Chưa tải được thống kê</Text> : null}
        <Text style={local.location}>{locationLine}</Text>
      </GradientHeader>

      <View style={local.section}>
        {profile.isError ? (
          <>
            <ErrorText>{profile.error.message}</ErrorText>
            <Text style={local.hint}>Hãy nhờ điều phối viên tạo hồ sơ tài xế cho bạn.</Text>
          </>
        ) : null}
        <ErrorText>{availabilityError ?? (location.error === GPS_WAITING ? null : location.error)}</ErrorText>
        {!availabilityError && location.error === GPS_WAITING ? <Text style={local.hint}>{GPS_WAITING}</Text> : null}

        <View style={local.sectionRow}>
          <Text style={local.sectionTitle}>Làm tiếp</Text>
          {active.length > 0 ? <Text style={local.count}>{active.length} đơn</Text> : null}
        </View>

        {loading ? (
          <View style={{ marginHorizontal: -space.lg }}>
            <SkeletonList count={2} />
          </View>
        ) : failed ? (
          <ErrorText>{failed.message}</ErrorText>
        ) : !next ? (
          <EmptyState
            icon="bicycle-outline"
            title={onDuty ? 'Đang chờ đơn mới…' : 'Bạn đang nghỉ'}
            message={onDuty ? 'Đơn mới sẽ hiện ở đây ngay khi được giao cho bạn.' : 'Bật “Đang nhận đơn” để nhận đơn.'}
          />
        ) : (
          <>
            <NextOrderCard key={next.assignmentId} order={next} />
            {rest.map((o) => (
              <DriverOrderCard key={o.assignmentId} order={o} />
            ))}
          </>
        )}
      </View>
    </ScrollView>
  )
}

function HeaderTile({ value, label }: { value: string; label: string }) {
  return (
    <View style={local.tile}>
      <Text style={local.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={local.tileLabel}>{label}</Text>
    </View>
  )
}

/** The big "Làm tiếp" card: route preview, where to go, and Gọi · Dẫn đường · next step. */
function NextOrderCard({ order }: { order: DriverOrderDto }) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const next = nextDriverAction(order.status)
  const target = navigationTarget(order)

  async function runNext() {
    if (!next) return
    await perform(next.action)
  }

  function onNextPress() {
    if (!next) return
    if (next.action !== 'deliver') {
      void runNext()
      return
    }
    confirmDelivered(order.orderNumber, () => void runNext())
  }

  async function perform(action: NonNullable<typeof next>['action']) {
    setBusy(true)
    setError(null)
    try {
      await runDriverAction(order.orderId, action, driverActionBody(action, ''))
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mở đơn ${order.orderNumber}`}
      onPress={() => router.push(`/driver/order/${order.orderId}`)}
      style={({ pressed }) => [local.next, pressed && { opacity: 0.92 }]}
    >
      {showsRoute(order.status) ? (
        <MiniRouteMap orderId={order.orderId} />
      ) : (
        <View style={local.pickupBox}>
          <Ionicons name="storefront-outline" size={22} color={color.primary} />
          <View style={{ flex: 1 }}>
            <Text style={local.pickupLabel}>Điểm lấy hàng</Text>
            <Text style={local.pickupAddress} numberOfLines={2}>
              {order.pickupAddress ?? 'Chưa có địa chỉ lấy hàng'}
            </Text>
          </View>
        </View>
      )}
      <View style={local.body}>
        <View style={local.topRow}>
          <Text style={local.meta} numberOfLines={1}>
            #{order.orderNumber} · Thu {formatMoney(order.totalAmount)}
          </Text>
          <StatusBadge status={order.status} kind="assignment" />
        </View>
        <Text style={local.big} numberOfLines={2}>
          {showsRoute(order.status) ? targetLine(order) : `Giao đến ${order.deliveryAddress}`}
        </Text>
        <ErrorText>{error}</ErrorText>
        <View style={local.buttons}>
          <SmallButton
            icon="call-outline"
            label="Gọi"
            onPress={() => void Linking.openURL(`tel:${order.recipientPhone}`)}
            accessibilityLabel={`Gọi ${order.recipientName}`}
          />
          {target ? (
            <SmallButton
              icon="navigate-outline"
              label="Dẫn đường"
              onPress={() => void Linking.openURL(mapsUrl(target.address, Platform.OS))}
            />
          ) : null}
          {next ? <SmallButton label={next.label} primary busy={busy} onPress={onNextPress} /> : null}
        </View>
      </View>
    </Pressable>
  )
}

function SmallButton({
  label,
  icon,
  primary,
  busy,
  onPress,
  accessibilityLabel,
}: {
  label: string
  icon?: IoniconName
  primary?: boolean
  busy?: boolean
  onPress: () => void
  accessibilityLabel?: string
}) {
  const fg = primary ? '#FFFFFF' : color.text
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!busy, busy: !!busy }}
      disabled={busy}
      onPress={() => {
        if (primary) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
        onPress()
      }}
      style={({ pressed }) => [local.small, primary && local.smallPrimary, pressed && { opacity: 0.8 }]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={16} color={fg} /> : null}
          <Text style={[local.smallText, { color: fg }]} numberOfLines={1}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  )
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  content: { paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  hi: { color: '#C9DAFF', fontSize: 14, fontFamily: font.medium },
  duty: { color: '#FFFFFF', fontSize: 20, fontFamily: font.bold, marginTop: 2 },
  tiles: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
  tile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.sm + 2, paddingVertical: 8, paddingHorizontal: 10 },
  tileValue: { color: '#FFFFFF', fontSize: 18, fontFamily: font.bold },
  tileLabel: { color: '#DCE6FF', fontSize: 11, fontFamily: font.medium },
  statsNote: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontFamily: font.regular, marginTop: space.sm },
  location: { color: '#C9DAFF', fontSize: 12, fontFamily: font.regular, marginTop: space.sm },
  section: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.md },
  hint: { color: color.muted, fontSize: 14, fontFamily: font.regular },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm },
  sectionTitle: { fontSize: 16, fontFamily: font.bold, color: color.text },
  count: { fontSize: 13, fontFamily: font.semibold, color: color.muted },
  next: { backgroundColor: color.card, borderRadius: radius.lg, overflow: 'hidden', ...shadow.card },
  pickupBox: {
    height: 120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    backgroundColor: color.primarySoft,
  },
  pickupLabel: { fontSize: 12, fontFamily: font.semibold, color: color.muted },
  pickupAddress: { fontSize: 15, fontFamily: font.semibold, color: color.text, marginTop: 2 },
  body: { padding: space.lg, paddingTop: space.md, gap: space.sm },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  meta: { flexShrink: 1, fontSize: 13, fontFamily: font.medium, color: color.muted },
  big: { fontSize: 17, fontFamily: font.bold, color: color.text },
  buttons: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  small: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.sm + 2,
    backgroundColor: '#EEF2F8',
    paddingHorizontal: space.sm,
  },
  smallPrimary: { flex: 1.4, backgroundColor: color.primary },
  smallText: { fontSize: 14, fontFamily: font.bold },
})
