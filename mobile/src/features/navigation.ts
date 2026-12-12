import type { AssignmentStatus, DriverOrderDto } from '../api/types'

export interface LatLng {
  latitude: number
  longitude: number
}

export interface NavigationTarget {
  kind: 'pickup' | 'delivery'
  address: string
}

/** Where the driver should head next: the pickup until the parcel is collected, then the customer. */
export function navigationTarget(order: Pick<DriverOrderDto, 'status' | 'pickupAddress' | 'deliveryAddress'>): NavigationTarget | null {
  if (order.status === 'ASSIGNED') {
    return order.pickupAddress
      ? { kind: 'pickup', address: order.pickupAddress }
      : { kind: 'delivery', address: order.deliveryAddress }
  }
  if (order.status === 'PICKED_UP' || order.status === 'IN_TRANSIT') {
    return { kind: 'delivery', address: order.deliveryAddress }
  }
  return null
}

/** The backend routes from the driver's last position to the delivery address, so the map only fits the way to the customer. */
export function showsRoute(status: AssignmentStatus): boolean {
  return status === 'PICKED_UP' || status === 'IN_TRANSIT'
}

/** Turn-by-turn directions in the phone's own maps app. */
export function mapsUrl(address: string, platform: string): string {
  const destination = encodeURIComponent(address)
  return platform === 'ios'
    ? `https://maps.apple.com/?daddr=${destination}&dirflg=d`
    : `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=two-wheeler`
}

/** Route geometry as map coordinates, without the points the backend flagged as invalid. */
export function routePoints(geometry: (LatLng & { valid?: boolean })[] | null | undefined): LatLng[] {
  return (geometry ?? [])
    .filter((p) => p.valid !== false)
    .map(({ latitude, longitude }) => ({ latitude, longitude }))
}

/** A map region that shows every point, with a margin around the edges. */
export function regionFor(points: LatLng[]) {
  if (points.length === 0) return null
  const lats = points.map((p) => p.latitude)
  const lons = points.map((p) => p.longitude)
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)]
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.4, 0.01),
    longitudeDelta: Math.max((maxLon - minLon) * 1.4, 0.01),
  }
}

/** "850 m" / "10,2 km" (Vietnamese decimal comma). */
export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1).replace('.', ',')} km`
}
