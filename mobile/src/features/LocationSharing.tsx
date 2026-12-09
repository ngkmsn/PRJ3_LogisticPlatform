import * as Location from 'expo-location'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { sendLocation } from '../api/endpoints'
import { heartbeatCoords, heartbeatDue } from './locationHeartbeat'

/** Shown (muted, not red) while the first GPS fix is pending. */
export const GPS_WAITING = 'Đang chờ tín hiệu GPS…'

/** Minimum time between two GPS uploads, so a moving phone does not flood the gateway. */
const SEND_EVERY_MS = 10_000
/** How often to check whether a standing-still heartbeat is due. */
const HEARTBEAT_CHECK_MS = 15_000

interface LocationSharingState {
  sharing: boolean
  lastSentAt: Date | null
  lastPosition: { latitude: number; longitude: number } | null
  error: string | null
  start(): Promise<void>
  stop(): void
  /** Order the driver is currently delivering; attached to each GPS upload. */
  setActiveOrderId(orderId: string | undefined): void
}

const LocationSharingContext = createContext<LocationSharingState | null>(null)

/** Foreground GPS sharing for the signed-in driver (only while the app is open). */
export function LocationSharingProvider({ children }: { children: ReactNode }) {
  const [sharing, setSharing] = useState(false)
  const [lastSentAt, setLastSentAt] = useState<Date | null>(null)
  const [lastPosition, setLastPosition] = useState<{ latitude: number; longitude: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const subscription = useRef<Location.LocationSubscription | null>(null)
  const lastSendTime = useRef(0)
  const activeOrderId = useRef<string | undefined>(undefined)
  const starting = useRef(false)
  const wanted = useRef(false)
  const latestCoords = useRef<Location.LocationObjectCoords | null>(null)
  const heartbeat = useRef<ReturnType<typeof setInterval> | null>(null)

  const upload = useCallback(async (coords: Location.LocationObjectCoords, force = false) => {
    latestCoords.current = coords
    const now = Date.now()
    if (!force && now - lastSendTime.current < SEND_EVERY_MS) return
    lastSendTime.current = now
    setLastPosition({ latitude: coords.latitude, longitude: coords.longitude })
    try {
      await sendLocation(coords.latitude, coords.longitude, {
        orderId: activeOrderId.current,
        accuracy: coords.accuracy ?? undefined,
        speed: coords.speed !== null && coords.speed >= 0 ? coords.speed : undefined,
        bearing: coords.heading !== null && coords.heading >= 0 ? coords.heading : undefined,
      })
      setLastSentAt(new Date())
      setError(null)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Không gửi được vị trí')
    }
  }, [])

  const stop = useCallback(() => {
    wanted.current = false
    subscription.current?.remove()
    subscription.current = null
    if (heartbeat.current) clearInterval(heartbeat.current)
    heartbeat.current = null
    setSharing(false)
  }, [])

  const start = useCallback(async () => {
    // Callers run this from effects, so it can be called again while a start is still awaiting.
    if (subscription.current || starting.current) return
    starting.current = true
    wanted.current = true
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (permission.status !== 'granted') {
        setError('Cần quyền vị trí để chia sẻ vị trí của bạn với khách hàng.')
        return
      }
      setError(null)
      const watch = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: SEND_EVERY_MS, distanceInterval: 15 },
        (position) => void upload(position.coords),
      )
      if (!wanted.current) {
        watch.remove() // stop() was called while we were starting
        return
      }
      subscription.current = watch
      setSharing(true)
      // The watch stays silent while the driver stands still; repeat the last position so the
      // backend does not mark a waiting driver's location as stale.
      heartbeat.current = setInterval(() => {
        const last = latestCoords.current
        if (last && heartbeatDue(lastSendTime.current, Date.now())) void upload(heartbeatCoords(last), true)
      }, HEARTBEAT_CHECK_MS)
      // Send a first position right away; without a GPS fix the watch above sends it later.
      try {
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
        await upload(current.coords, true)
      } catch {
        setError(GPS_WAITING)
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Không bật được chia sẻ vị trí')
    } finally {
      starting.current = false
    }
  }, [upload])

  const setActiveOrderId = useCallback((orderId: string | undefined) => {
    activeOrderId.current = orderId
  }, [])

  useEffect(() => stop, [stop])

  const value = useMemo(
    () => ({ sharing, lastSentAt, lastPosition, error, start, stop, setActiveOrderId }),
    [sharing, lastSentAt, lastPosition, error, start, stop, setActiveOrderId],
  )
  return <LocationSharingContext.Provider value={value}>{children}</LocationSharingContext.Provider>
}

export function useLocationSharing(): LocationSharingState {
  const ctx = useContext(LocationSharingContext)
  if (!ctx) throw new Error('useLocationSharing must be used inside LocationSharingProvider')
  return ctx
}
