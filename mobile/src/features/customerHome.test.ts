import type { OrderDto, OrderStatus } from '../api/types'
import { driverLine, hasDriver, ongoingOrders } from './customerHome'

const order = (id: string, status: OrderStatus) => ({ id, status }) as OrderDto

describe('ongoingOrders', () => {
  it('keeps orders that are neither delivered nor cancelled, at most 3, in the given order', () => {
    const list = [
      order('1', 'DELIVERED'),
      order('2', 'PENDING'),
      order('3', 'CANCELLED'),
      order('4', 'IN_TRANSIT'),
      order('5', 'CONFIRMED'),
      order('6', 'ASSIGNED'),
    ]
    expect(ongoingOrders(list).map((o) => o.id)).toEqual(['2', '4', '5'])
    expect(ongoingOrders([])).toEqual([])
  })
})

describe('driver name on the home card', () => {
  it('asks tracking only while a driver holds the order', () => {
    expect(hasDriver('ASSIGNED')).toBe(true)
    expect(hasDriver('PICKED_UP')).toBe(true)
    expect(hasDriver('IN_TRANSIT')).toBe(true)
    expect(hasDriver('PENDING')).toBe(false)
    expect(hasDriver('CONFIRMED')).toBe(false)
  })

  it('shows the name when known', () => {
    expect(driverLine('IN_TRANSIT', 'Trần Văn Nam')).toEqual({ name: 'Trần Văn Nam' })
  })

  it('says "Đã có tài xế" while a driver holds the order but no name is known (no GPS fix yet)', () => {
    expect(driverLine('ASSIGNED', null)).toEqual({ text: 'Đã có tài xế' })
    expect(driverLine('PICKED_UP', undefined)).toEqual({ text: 'Đã có tài xế' })
    expect(driverLine('IN_TRANSIT', null)).toEqual({ text: 'Đã có tài xế' })
  })

  it('says "Đang tìm tài xế" while no driver holds the order', () => {
    expect(driverLine('PENDING', undefined)).toEqual({ text: 'Đang tìm tài xế' })
    expect(driverLine('CONFIRMED', null)).toEqual({ text: 'Đang tìm tài xế' })
  })
})
