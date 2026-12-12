import type { DriverOrderDto } from '../api/types'
import { pickNextOrder } from './nextOrder'

const order = (id: string, status: string, assignedAt: string) =>
  ({ assignmentId: id, orderId: `o-${id}`, status, assignedAt }) as unknown as DriverOrderDto

describe('pickNextOrder', () => {
  it('puts in-transit first, then picked up, then waiting for pickup', () => {
    const orders = [
      order('a', 'ASSIGNED', '2026-12-09T08:00:00Z'),
      order('b', 'PICKED_UP', '2026-12-09T09:00:00Z'),
      order('c', 'IN_TRANSIT', '2026-12-09T10:00:00Z'),
      order('d', 'ASSIGNED', '2026-12-09T07:00:00Z'),
    ]
    const { next, rest } = pickNextOrder(orders)
    expect(next?.assignmentId).toBe('c')
    expect(rest.map((o) => o.assignmentId)).toEqual(['b', 'd', 'a'])
  })

  it('breaks a tie on status with the order assigned earlier', () => {
    const orders = [order('late', 'IN_TRANSIT', '2026-12-09T10:00:00Z'), order('early', 'IN_TRANSIT', '2026-12-09T08:00:00Z')]
    const { next, rest } = pickNextOrder(orders)
    expect(next?.assignmentId).toBe('early')
    expect(rest.map((o) => o.assignmentId)).toEqual(['late'])
  })

  it('does not reorder the caller list', () => {
    const orders = [order('a', 'ASSIGNED', '2026-12-09T08:00:00Z'), order('b', 'IN_TRANSIT', '2026-12-09T09:00:00Z')]
    pickNextOrder(orders)
    expect(orders.map((o) => o.assignmentId)).toEqual(['a', 'b'])
  })

  it('has nothing next for an empty list', () => {
    expect(pickNextOrder([])).toEqual({ next: null, rest: [] })
  })
})
