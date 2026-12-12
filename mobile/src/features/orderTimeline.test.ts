import type { OrderStatus, OrderStatusHistoryDto } from '../api/types'
import { formatTime } from '../copy/vi'
import { buildTimeline, isRedelivering, recentActivity } from './orderTimeline'

let seq = 0
function row(
  previousStatus: OrderStatus | null,
  newStatus: OrderStatus,
  minute: number,
  reason: string | null = null,
): OrderStatusHistoryDto {
  seq += 1
  return {
    id: `h${seq}`,
    previousStatus,
    newStatus,
    changedByRole: 'SYSTEM',
    reason,
    createdAt: `2026-12-09T08:${String(minute).padStart(2, '0')}:00Z`,
  }
}

const FAILURE_REASON = 'Giao hàng thất bại, chờ điều phối lại: CUSTOMER_UNAVAILABLE - Khach khong nghe'

describe('buildTimeline', () => {
  it('happy path: done steps, the current one, then the remaining forward steps', () => {
    const history = [
      row(null, 'PENDING', 0, 'Đơn hàng được khởi tạo thành công'),
      row('PENDING', 'ASSIGNED', 5, 'Đã phân công tài xế'),
      row('ASSIGNED', 'PICKED_UP', 20),
    ]
    const items = buildTimeline(history, 'PICKED_UP')
    expect(items.map((i) => [i.title, i.state])).toEqual([
      ['Đang tìm tài xế', 'done'],
      ['Đã có tài xế', 'done'],
      ['Đã lấy hàng', 'current'],
      ['Đang giao', 'upcoming'],
      ['Đã giao', 'upcoming'],
    ])
    expect(items[0].time).toBe(formatTime(history[0].createdAt))
    expect(items[2].time).toBe(formatTime(history[2].createdAt))
    expect(items[3].time).toBeUndefined()
    expect(new Set(items.map((i) => i.key)).size).toBe(items.length)
  })

  it('sorts rows oldest first whatever order the API returns', () => {
    const history = [row('PENDING', 'ASSIGNED', 5), row(null, 'PENDING', 0)]
    expect(buildTimeline(history, 'ASSIGNED').map((i) => i.title).slice(0, 2)).toEqual(['Đang tìm tài xế', 'Đã có tài xế'])
  })

  it('failure then reassignment: shows the failure with a Vietnamese reason and carries on', () => {
    const history = [
      row(null, 'PENDING', 0, 'Đơn hàng được khởi tạo thành công'),
      row('PENDING', 'ASSIGNED', 5, 'Đã phân công tài xế'),
      row('ASSIGNED', 'PICKED_UP', 10),
      row('PICKED_UP', 'IN_TRANSIT', 15),
      row('IN_TRANSIT', 'CONFIRMED', 30, FAILURE_REASON),
      row('CONFIRMED', 'ASSIGNED', 40, 'Đã phân công tài xế'),
    ]
    const items = buildTimeline(history, 'ASSIGNED')

    const failedIndex = items.findIndex((i) => i.state === 'failed')
    expect(failedIndex).toBeGreaterThan(-1)
    expect(items[failedIndex]).toMatchObject({
      title: 'Giao không thành công',
      detail: 'Khách không nghe máy / vắng nhà',
      time: formatTime(history[4].createdAt),
    })
    expect(items[failedIndex + 1]).toMatchObject({ title: 'Đang sắp xếp giao lại', state: 'done' })

    const reached = items.filter((i) => i.state !== 'upcoming')
    expect(reached[reached.length - 1]).toMatchObject({ title: 'Đã có tài xế', state: 'current' })
    expect(items.filter((i) => i.state === 'upcoming').map((i) => i.title)).toEqual(['Đã lấy hàng', 'Đang giao', 'Đã giao'])
    expect(new Set(items.map((i) => i.key)).size).toBe(items.length)
  })

  it('marks the re-arranging step current while no new driver is assigned yet', () => {
    const history = [row(null, 'PENDING', 0), row('PICKED_UP', 'IN_TRANSIT', 15), row('IN_TRANSIT', 'CONFIRMED', 30, FAILURE_REASON)]
    const items = buildTimeline(history, 'CONFIRMED')
    const reached = items.filter((i) => i.state !== 'upcoming')
    expect(reached[reached.length - 1]).toMatchObject({ title: 'Đang sắp xếp giao lại', state: 'current' })
    expect(items.filter((i) => i.state === 'upcoming')).toHaveLength(4)
  })

  it('falls back to "Lý do khác" for an unknown failure code', () => {
    const history = [row('IN_TRANSIT', 'CONFIRMED', 30, 'Giao hàng thất bại, chờ điều phối lại: SOMETHING_ELSE')]
    expect(buildTimeline(history, 'CONFIRMED')[0]).toMatchObject({ state: 'failed', detail: 'Lý do khác' })
  })

  it('cancelled: last step is done and nothing is upcoming', () => {
    const history = [row(null, 'PENDING', 0), row('PENDING', 'CANCELLED', 3)]
    const items = buildTimeline(history, 'CANCELLED')
    expect(items.map((i) => [i.title, i.state])).toEqual([
      ['Đang tìm tài xế', 'done'],
      ['Đã hủy', 'done'],
    ])
  })

  it('delivered: every step done, nothing upcoming', () => {
    const history = [
      row(null, 'PENDING', 0),
      row('PENDING', 'ASSIGNED', 1),
      row('ASSIGNED', 'PICKED_UP', 2),
      row('PICKED_UP', 'IN_TRANSIT', 3),
      row('IN_TRANSIT', 'DELIVERED', 4),
    ]
    const items = buildTimeline(history, 'DELIVERED')
    expect(items.every((i) => i.state === 'done')).toBe(true)
    expect(items[items.length - 1].title).toBe('Đã giao')
  })

  it('shows the current status even before any history has loaded', () => {
    const items = buildTimeline([], 'PENDING')
    expect(items[0]).toMatchObject({ title: 'Đang tìm tài xế', state: 'current' })
    expect(items.filter((i) => i.state === 'upcoming')).toHaveLength(4)
  })
})

describe('failure at pickup', () => {
  it('treats PICKED_UP -> CONFIRMED as a failed delivery', () => {
    const history = [row(null, 'PENDING', 0), row('PICKED_UP', 'CONFIRMED', 30, FAILURE_REASON)]
    expect(buildTimeline(history, 'CONFIRMED').map((i) => i.state)).toContain('failed')
    expect(isRedelivering(history)).toBe(true)
    expect(recentActivity([{ orderId: 'o', orderNumber: 'N', history }])[0].label).toBe('Giao không thành công')
  })
})

describe('isRedelivering', () => {
  it('is true when the latest change is a failed delivery sent back for re-dispatch', () => {
    expect(isRedelivering([row(null, 'PENDING', 0), row('IN_TRANSIT', 'CONFIRMED', 30, FAILURE_REASON)])).toBe(true)
  })

  it('is false otherwise', () => {
    expect(isRedelivering([])).toBe(false)
    expect(isRedelivering([row(null, 'PENDING', 0), row('PENDING', 'CONFIRMED', 1)])).toBe(false)
    expect(isRedelivering([row('IN_TRANSIT', 'CONFIRMED', 30, FAILURE_REASON), row('CONFIRMED', 'ASSIGNED', 40)])).toBe(false)
  })
})

describe('recentActivity', () => {
  it('merges the histories of several orders, newest first, capped, with Vietnamese labels', () => {
    const a = [row(null, 'PENDING', 0), row('PENDING', 'ASSIGNED', 10), row('IN_TRANSIT', 'CONFIRMED', 30, FAILURE_REASON)]
    const b = [row(null, 'PENDING', 5), row('PENDING', 'CANCELLED', 20)]
    const items = recentActivity(
      [
        { orderId: 'A', orderNumber: 'ORD-A', history: a },
        { orderId: 'B', orderNumber: 'ORD-B', history: b },
      ],
      4,
    )
    expect(items.map((i) => [i.orderNumber, i.label])).toEqual([
      ['ORD-A', 'Giao không thành công'],
      ['ORD-B', 'Đã hủy'],
      ['ORD-A', 'Đã có tài xế'],
      ['ORD-B', 'Đang tìm tài xế'],
    ])
    expect(items[0]).toMatchObject({ orderId: 'A', time: formatTime(a[2].createdAt) })
    expect(new Set(items.map((i) => i.key)).size).toBe(4)
  })
})
