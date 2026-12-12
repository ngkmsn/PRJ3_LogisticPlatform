import type { DriverOrderDto } from '../api/types'

/**
 * Merges the driver's per-status order lists into one list without duplicates.
 *
 * The lists are fetched separately (one query per status), so right after a status change the
 * order can sit in two of them until the older query refetches. Pass the lists from the most
 * advanced status to the least: the first copy of each assignment, the most advanced, is kept.
 */
export function mergeActiveOrders(lists: (DriverOrderDto[] | undefined)[]): DriverOrderDto[] {
  const seen = new Set<string>()
  const merged: DriverOrderDto[] = []
  for (const list of lists) {
    for (const order of list ?? []) {
      if (seen.has(order.assignmentId)) continue
      seen.add(order.assignmentId)
      merged.push(order)
    }
  }
  return merged
}
