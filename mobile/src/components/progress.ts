import type { OrderStatus } from '../api/types'

const PROGRESS: Record<OrderStatus, number> = {
  PENDING: 0.15,
  CONFIRMED: 0.25,
  ASSIGNED: 0.4,
  PICKED_UP: 0.6,
  IN_TRANSIT: 0.8,
  DELIVERED: 1,
  CANCELLED: 0,
}

/** How far along an order is, 0..1, for the customer progress bar. */
export function orderProgress(status: OrderStatus): number {
  return PROGRESS[status] ?? 0
}
