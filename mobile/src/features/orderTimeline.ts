import type { OrderStatus, OrderStatusHistoryDto } from '../api/types'
import type { TimelineItem } from '../components/Timeline'
import { failureReasonLabel, formatTime, statusLabel } from '../copy/vi'

/** Forward delivery steps shown greyed out after the current status. */
const FORWARD: OrderStatus[] = ['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED']

/** Steps before the first forward step: everything is still ahead of them. */
const BEFORE_FORWARD: OrderStatus[] = ['PENDING', 'CONFIRMED']

const FINISHED: OrderStatus[] = ['DELIVERED', 'CANCELLED']

function oldestFirst(history: OrderStatusHistoryDto[]): OrderStatusHistoryDto[] {
  return [...history].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
}

/** A failed delivery: order-service moves the order from PICKED_UP or IN_TRANSIT back to CONFIRMED. */
function isFailureRow(row: OrderStatusHistoryDto): boolean {
  return row.newStatus === 'CONFIRMED' && (row.previousStatus === 'IN_TRANSIT' || row.previousStatus === 'PICKED_UP')
}

/**
 * Failure code from a reason like "Giao hàng thất bại, chờ điều phối lại: CUSTOMER_UNAVAILABLE - …":
 * the text after ": ", cut at the first " - " or space.
 */
export function failureCode(reason?: string | null): string {
  if (!reason) return ''
  const at = reason.indexOf(': ')
  if (at < 0) return ''
  const rest = reason.slice(at + 2).trim()
  return rest.split(' - ')[0].split(' ')[0]
}

/** Timeline of what actually happened to an order (failures included), then the steps still ahead. */
export function buildTimeline(history: OrderStatusHistoryDto[], current: OrderStatus): TimelineItem[] {
  const items: TimelineItem[] = []
  const rows = oldestFirst(history)

  for (const row of rows) {
    if (isFailureRow(row)) {
      const code = failureCode(row.reason)
      items.push({
        key: `${row.id}-failed`,
        title: 'Giao không thành công',
        detail: code ? failureReasonLabel(code) : undefined,
        time: formatTime(row.createdAt),
        state: 'failed',
      })
      items.push({ key: row.id, title: statusLabel('CONFIRMED', 'order', { redelivering: true }), state: 'done' })
    } else {
      items.push({ key: row.id, title: statusLabel(row.newStatus, 'order'), time: formatTime(row.createdAt), state: 'done' })
    }
  }

  // History can lag behind the order (or not be loaded yet): show the current status anyway.
  const last = rows[rows.length - 1]
  if (!last || last.newStatus !== current) {
    items.push({ key: `now-${current}`, title: statusLabel(current, 'order'), state: 'done' })
  }

  if (!FINISHED.includes(current)) items[items.length - 1].state = 'current'

  if (current !== 'CANCELLED') {
    const from = BEFORE_FORWARD.includes(current) ? 0 : FORWARD.indexOf(current) + 1
    for (const status of FORWARD.slice(from)) {
      items.push({ key: `up-${status}`, title: statusLabel(status, 'order'), state: 'upcoming' })
    }
  }

  return items
}

/** True when the latest change sent a failed delivery back for re-dispatch (CONFIRMED reads "Đang sắp xếp giao lại"). */
export function isRedelivering(history: OrderStatusHistoryDto[]): boolean {
  const rows = oldestFirst(history)
  const last = rows[rows.length - 1]
  return !!last && isFailureRow(last)
}

export interface ActivityItem {
  key: string
  orderId: string
  orderNumber: string
  label: string
  time: string
}

/** The newest status changes across several orders (bell feed): "mã đơn · nhãn · giờ". */
export function recentActivity(
  orders: { orderId: string; orderNumber: string; history: OrderStatusHistoryDto[] }[],
  limit = 10,
): ActivityItem[] {
  return orders
    .flatMap(({ orderId, orderNumber, history }) => history.map((row) => ({ orderId, orderNumber, row })))
    .sort((a, b) => Date.parse(b.row.createdAt) - Date.parse(a.row.createdAt))
    .slice(0, limit)
    .map(({ orderId, orderNumber, row }) => ({
      key: `${orderId}-${row.id}`,
      orderId,
      orderNumber,
      label: isFailureRow(row) ? 'Giao không thành công' : statusLabel(row.newStatus, 'order'),
      time: formatTime(row.createdAt),
    }))
}
