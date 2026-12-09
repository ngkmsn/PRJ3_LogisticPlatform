import type { DriverOrderDto } from '../api/types'
import { computeDriverStats } from './driverStats'

// Local-time dates, as the phone sees them.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString()
const NOW = new Date(2026, 11, 9, 18, 0)

const delivered = (day: number, amount = 100_000, pickedUpMinutesBefore = 30) =>
  ({
    status: 'DELIVERED',
    totalAmount: amount,
    deliveredAt: at(day, 12),
    pickedUpAt: at(day, 12, -pickedUpMinutesBefore),
  }) as unknown as DriverOrderDto
const failed = (day: number) => ({ status: 'FAILED', totalAmount: 50_000, failedAt: at(day, 9) }) as unknown as DriverOrderDto
const active = { status: 'IN_TRANSIT', totalAmount: 70_000 } as unknown as DriverOrderDto

describe('computeDriverStats', () => {
  const orders = [delivered(9, 120_000, 20), delivered(9, 80_000, 40), failed(9), delivered(7), failed(1), delivered(2), active]
  const stats = computeDriverStats(orders, NOW)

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

  it('counts every finished delivery for the all-time total and ignores active ones', () => {
    expect(stats.allTime).toEqual({ delivered: 4, failed: 2 })
  })

  it('has no success rate or average when nothing finished this week', () => {
    const empty = computeDriverStats([active], NOW)
    expect(empty.week.successRate).toBeNull()
    expect(empty.week.avgDeliveryMinutes).toBeNull()
  })
})
