import type { DriverDeliveryDto } from '../api/types'
import { computeDriverStats, localDayKey } from './driverStats'

// Local-time dates, as the phone sees them.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString()
const NOW = new Date(2026, 11, 9, 18, 0)

let seq = 0
const delivered = (day: number, amount = 100_000, pickedUpMinutesBefore: number | null = 30): DriverDeliveryDto => ({
  orderId: `o${++seq}`,
  orderNumber: `ORD-${seq}`,
  deliveryAddress: 'Hồ Gươm',
  outcome: 'DELIVERED',
  finishedAt: at(day, 12),
  ...(pickedUpMinutesBefore === null ? {} : { pickedUpAt: at(day, 12, -pickedUpMinutesBefore) }),
  totalAmount: amount,
})
const failed = (day: number): DriverDeliveryDto => ({
  orderId: `o${++seq}`,
  orderNumber: `ORD-${seq}`,
  deliveryAddress: 'Hồ Gươm',
  outcome: 'FAILED',
  finishedAt: at(day, 9),
  pickedUpAt: at(day, 8),
  totalAmount: 50_000,
  failureReason: 'CUSTOMER_UNAVAILABLE',
})

describe('computeDriverStats', () => {
  const rows = [delivered(9, 120_000, 20), delivered(9, 80_000, 40), failed(9), delivered(7), failed(1), delivered(2)]
  const stats = computeDriverStats(rows, NOW)

  it('counts today separately, with cash collected only from delivered orders', () => {
    expect(stats.today).toEqual({ delivered: 2, failed: 1, collected: 200_000 })
  })

  it('covers the last 7 days including today', () => {
    // Window is 3–9 Dec: two on the 9th and one on the 7th; the 2nd and the failure on the 1st fall outside.
    expect(stats.week.delivered).toBe(3)
    expect(stats.week.failed).toBe(1)
  })

  it('works out the success rate and the average pickup-to-door time', () => {
    expect(stats.week.successRate).toBeCloseTo(3 / 4)
    expect(stats.week.avgDeliveryMinutes).toBe(30)
  })

  it('returns one bar per day, oldest first, ending today', () => {
    expect(stats.days).toHaveLength(7)
    expect(stats.days[6]).toMatchObject({ label: '09/12', delivered: 2, failed: 1, isToday: true })
    expect(stats.days[4]).toMatchObject({ label: '07/12', delivered: 1, failed: 0 })
    expect(stats.days[0].label).toBe('03/12')
  })

  it('counts every row for the all-time total', () => {
    expect(stats.allTime).toEqual({ delivered: 4, failed: 2 })
  })

  it('reassigned failure still counts: a FAILED row is a failure for this driver', () => {
    // my-deliveries keeps the failure even after the order was handed to another driver.
    const s = computeDriverStats([delivered(9), failed(9)], NOW)
    expect(s.week.failed).toBe(1)
    expect(s.week.successRate).toBe(0.5)
    expect(s.today.collected).toBe(100_000)
  })

  it('seeded instant pickup ignored: pickup and delivery in the same second are left out of the average', () => {
    const s = computeDriverStats([delivered(9, 100_000, 0), delivered(9, 100_000, 40)], NOW)
    expect(s.week.avgDeliveryMinutes).toBe(40)
  })

  it('skips deliveries under 30 seconds or without a pickup time in the average', () => {
    const quick = { ...delivered(9), pickedUpAt: new Date(new Date(at(9, 12)).getTime() - 29_000).toISOString() }
    const s = computeDriverStats([quick, delivered(9, 100_000, null), delivered(9, 100_000, 20)], NOW)
    expect(s.week.avgDeliveryMinutes).toBe(20)
    expect(s.week.delivered).toBe(3)
  })

  it('empty: no success rate or average', () => {
    const empty = computeDriverStats([], NOW)
    expect(empty.week.successRate).toBeNull()
    expect(empty.week.avgDeliveryMinutes).toBeNull()
    expect(empty.allTime).toEqual({ delivered: 0, failed: 0 })
  })
})

describe('localDayKey', () => {
  it('changes at local midnight only', () => {
    expect(localDayKey(new Date(2026, 11, 9, 23, 59))).not.toBe(localDayKey(new Date(2026, 11, 10, 0, 1)))
    expect(localDayKey(new Date(2026, 11, 9, 0, 1))).toBe(localDayKey(new Date(2026, 11, 9, 23, 59)))
  })
})
