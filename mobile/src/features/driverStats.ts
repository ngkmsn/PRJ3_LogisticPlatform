import type { DriverDeliveryDto } from '../api/types'

export interface DayBar {
  /** dd/MM */
  label: string
  delivered: number
  failed: number
  isToday: boolean
}

export interface DriverStats {
  today: { delivered: number; failed: number; collected: number }
  week: { delivered: number; failed: number; successRate: number | null; avgDeliveryMinutes: number | null }
  /** The last 7 days, oldest first, ending today. */
  days: DayBar[]
  allTime: { delivered: number; failed: number }
}

const DAYS = 7
/** Seed data records pickup and delivery in the same second; anything this quick is not a real trip. */
const MIN_TRIP_MS = 30_000

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/** Local calendar day of `d`; changes at the phone's midnight. */
export function localDayKey(d: Date): string {
  return dayKey(d)
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Delivery statistics for the driver, in the phone's local days, from `my-deliveries` rows.
 * Each row is one finished attempt, so a failure stays counted after the order is reassigned.
 */
export function computeDriverStats(deliveries: DriverDeliveryDto[], now: Date = new Date()): DriverStats {
  const today = startOfDay(now)
  const days: DayBar[] = []
  const byKey = new Map<string, DayBar>()
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
    const bar = { label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, delivered: 0, failed: 0, isToday: i === 0 }
    days.push(bar)
    byKey.set(dayKey(d), bar)
  }

  const stats: DriverStats = {
    today: { delivered: 0, failed: 0, collected: 0 },
    week: { delivered: 0, failed: 0, successRate: null, avgDeliveryMinutes: null },
    days,
    allTime: { delivered: 0, failed: 0 },
  }
  const deliveryMinutes: number[] = []
  const todayKey = dayKey(today)

  for (const row of deliveries) {
    const ok = row.outcome === 'DELIVERED'
    if (ok) stats.allTime.delivered++
    else stats.allTime.failed++

    const finished = new Date(row.finishedAt)
    if (Number.isNaN(finished.getTime())) continue
    const bar = byKey.get(dayKey(finished))
    if (!bar) continue

    if (ok) {
      bar.delivered++
      stats.week.delivered++
      const tripMs = row.pickedUpAt ? finished.getTime() - new Date(row.pickedUpAt).getTime() : NaN
      if (tripMs >= MIN_TRIP_MS) deliveryMinutes.push(tripMs / 60_000)
    } else {
      bar.failed++
      stats.week.failed++
    }
    if (dayKey(finished) === todayKey) {
      if (ok) {
        stats.today.delivered++
        stats.today.collected += Number(row.totalAmount) || 0
      } else {
        stats.today.failed++
      }
    }
  }

  const finishedThisWeek = stats.week.delivered + stats.week.failed
  if (finishedThisWeek > 0) stats.week.successRate = stats.week.delivered / finishedThisWeek
  if (deliveryMinutes.length > 0) {
    stats.week.avgDeliveryMinutes = Math.round(deliveryMinutes.reduce((a, b) => a + b, 0) / deliveryMinutes.length)
  }
  return stats
}
