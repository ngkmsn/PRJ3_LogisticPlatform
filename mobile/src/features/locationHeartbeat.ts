import type { LocationObjectCoords } from 'expo-location'

/**
 * How often to re-send the last position while the driver stands still. The GPS watch only reports
 * after 15 m of movement, and the backend treats a position older than 30 minutes as stale (lower
 * ranking for new orders, a warning on the customer's map), so a waiting driver must still report.
 */
export const HEARTBEAT_MS = 60_000

/** True when nothing has been sent for a full interval. `lastSentAt` is 0 before the first send. */
export function heartbeatDue(lastSentAt: number, now: number, every: number = HEARTBEAT_MS): boolean {
  return lastSentAt > 0 && now - lastSentAt >= every
}

/** The last position, repeated without speed or heading: the driver has not moved since. */
export function heartbeatCoords(coords: LocationObjectCoords): LocationObjectCoords {
  return { ...coords, heading: null, speed: null }
}
