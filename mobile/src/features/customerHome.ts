import type { OrderDto, OrderStatus } from '../api/types'

/** Orders shown under "Đơn đang giao" on the customer home. */
export const ONGOING_LIMIT = 3

/** Not delivered or cancelled yet, newest first as listed, at most `limit`. */
export function ongoingOrders(orders: OrderDto[], limit = ONGOING_LIMIT): OrderDto[] {
  return orders.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').slice(0, limit)
}

/** A driver holds the order, so tracking can name them. */
export function hasDriver(status: OrderStatus): boolean {
  return status === 'ASSIGNED' || status === 'PICKED_UP' || status === 'IN_TRANSIT'
}

/**
 * Driver line on a home card: the name when known; "Đã có tài xế" while a driver holds the order but
 * tracking has no name yet (no GPS fix right after assignment); "Đang tìm tài xế" otherwise.
 */
export function driverLine(status: OrderStatus, name: string | null | undefined): { name: string } | { text: string } {
  if (!hasDriver(status)) return { text: 'Đang tìm tài xế' }
  return name ? { name } : { text: 'Đã có tài xế' }
}
