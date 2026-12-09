import type { DriverOrderDto } from '../api/types'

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

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Delivery statistics for the driver, in the phone's local days. */
export function computeDriverStats(orders: DriverOrderDto[], now: Date = new Date()): DriverStats {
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

  for (const o of orders) {
    const finishedAt = o.status === 'DELIVERED' ? o.deliveredAt : o.status === 'FAILED' ? o.failedAt : null
    if (o.status === 'DELIVERED') stats.allTime.delivered++
    if (o.status === 'FAILED') stats.allTime.failed++
    if (!finishedAt) continue

    const finished = new Date(finishedAt)
    const bar = byKey.get(dayKey(finished))
    if (!bar) continue

    if (o.status === 'DELIVERED') {
      bar.delivered++
      stats.week.delivered++
      if (o.pickedUpAt) deliveryMinutes.push((finished.getTime() - new Date(o.pickedUpAt).getTime()) / 60_000)
    } else {
      bar.failed++
      stats.week.failed++
    }
    if (dayKey(finished) === todayKey) {
      if (o.status === 'DELIVERED') {
        stats.today.delivered++
        stats.today.collected += Number(o.totalAmount) || 0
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
