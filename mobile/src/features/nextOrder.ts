import type { AssignmentStatus, DriverOrderDto } from '../api/types'

/** Spec §8: the order on its way first, then one already picked up, then one waiting for pickup. */
const RANK: Partial<Record<AssignmentStatus, number>> = { IN_TRANSIT: 0, PICKED_UP: 1, ASSIGNED: 2 }

const rank = (o: DriverOrderDto) => RANK[o.status] ?? 3
const assignedTime = (o: DriverOrderDto) => {
  const t = new Date(o.assignedAt ?? o.createdAt ?? '').getTime()
  return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t
}

/** The order for "Làm tiếp" and the rest in working order; ties go to the order assigned earlier. */
export function pickNextOrder(orders: DriverOrderDto[]): { next: DriverOrderDto | null; rest: DriverOrderDto[] } {
  const sorted = [...orders].sort((a, b) => rank(a) - rank(b) || assignedTime(a) - assignedTime(b))
  return { next: sorted[0] ?? null, rest: sorted.slice(1) }
}
