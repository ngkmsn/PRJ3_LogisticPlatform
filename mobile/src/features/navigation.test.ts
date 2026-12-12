import type { DriverOrderDto } from '../api/types'
import { formatDistance, mapsUrl, navigationTarget, regionFor, routePoints, showsRoute } from './navigation'

const order = (status: string, pickupAddress: string | null = 'Số 1 Tràng Tiền') =>
  ({ status, pickupAddress, deliveryAddress: '12 Hàng Bài, Hoàn Kiếm' }) as unknown as DriverOrderDto

describe('navigationTarget', () => {
  it('heads to the pickup before the parcel is collected', () => {
    expect(navigationTarget(order('ASSIGNED'))).toEqual({ kind: 'pickup', address: 'Số 1 Tràng Tiền' })
  })

  it('heads to the customer once the parcel is collected', () => {
    expect(navigationTarget(order('PICKED_UP'))).toEqual({ kind: 'delivery', address: '12 Hàng Bài, Hoàn Kiếm' })
    expect(navigationTarget(order('IN_TRANSIT'))).toEqual({ kind: 'delivery', address: '12 Hàng Bài, Hoàn Kiếm' })
  })

  it('falls back to the customer when the order has no pickup address', () => {
    expect(navigationTarget(order('ASSIGNED', null))?.kind).toBe('delivery')
  })

  it('has nothing to navigate to once the delivery is over', () => {
    expect(navigationTarget(order('DELIVERED'))).toBeNull()
    expect(navigationTarget(order('FAILED'))).toBeNull()
  })
})

describe('showsRoute', () => {
  it('shows the route map only on the way to the customer', () => {
    expect(['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'].filter((s) => showsRoute(s as never))).toEqual(['PICKED_UP', 'IN_TRANSIT'])
  })
})

describe('mapsUrl', () => {
  it('opens Apple Maps on iOS and Google Maps elsewhere, with the address encoded', () => {
    expect(mapsUrl('12 Hàng Bài', 'ios')).toBe('https://maps.apple.com/?daddr=12%20H%C3%A0ng%20B%C3%A0i&dirflg=d')
    expect(mapsUrl('12 Hàng Bài', 'android')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=12%20H%C3%A0ng%20B%C3%A0i&travelmode=two-wheeler',
    )
  })
})

describe('routePoints', () => {
  it('drops points the backend marked invalid', () => {
    expect(
      routePoints([
        { latitude: 21, longitude: 105, valid: true },
        { latitude: 0, longitude: 0, valid: false },
        { latitude: 21.1, longitude: 105.1 },
      ]),
    ).toEqual([
      { latitude: 21, longitude: 105 },
      { latitude: 21.1, longitude: 105.1 },
    ])
  })
})

describe('regionFor', () => {
  it('frames all points with some margin', () => {
    const r = regionFor([
      { latitude: 21.0, longitude: 105.8 },
      { latitude: 21.1, longitude: 105.9 },
    ])!
    expect(r.latitude).toBeCloseTo(21.05)
    expect(r.longitude).toBeCloseTo(105.85)
    expect(r.latitudeDelta).toBeGreaterThan(0.1)
    expect(r.longitudeDelta).toBeGreaterThan(0.1)
  })

  it('returns null without points', () => {
    expect(regionFor([])).toBeNull()
  })
})

describe('formatDistance', () => {
  it('uses metres below one kilometre', () => {
    expect(formatDistance(850)).toBe('850 m')
    expect(formatDistance(10244.7)).toBe('10,2 km')
  })
})
