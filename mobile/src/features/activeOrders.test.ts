import type { DriverOrderDto } from '../api/types'
import { mergeActiveOrders } from './activeOrders'

const order = (assignmentId: string, status: string) => ({ assignmentId, orderId: `o-${assignmentId}`, status }) as unknown as DriverOrderDto

describe('mergeActiveOrders', () => {
  it('keeps one copy of an order that is briefly in two status lists, with the newer status', () => {
    const pickedUp = [order('a1', 'PICKED_UP')]
    const staleAssigned = [order('a1', 'ASSIGNED'), order('a2', 'ASSIGNED')]

    const merged = mergeActiveOrders([[], pickedUp, staleAssigned])

    expect(merged.map((o) => [o.assignmentId, o.status])).toEqual([
      ['a1', 'PICKED_UP'],
      ['a2', 'ASSIGNED'],
    ])
  })

  it('skips lists that have not loaded yet', () => {
    expect(mergeActiveOrders([undefined, [order('a1', 'ASSIGNED')]])).toHaveLength(1)
  })
})
