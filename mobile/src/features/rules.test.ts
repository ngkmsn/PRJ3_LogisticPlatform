import { canCancel, canTrack, driverActionBody, nextDriverAction, canReportFailure, validateOrderForm } from './rules'

describe('nextDriverAction', () => {
  it('walks a delivery forward one step at a time', () => {
    expect(nextDriverAction('ASSIGNED')).toEqual({ action: 'pickup', label: 'Đã lấy hàng' })
    expect(nextDriverAction('PICKED_UP')).toEqual({ action: 'start-transit', label: 'Bắt đầu giao' })
    expect(nextDriverAction('IN_TRANSIT')).toEqual({ action: 'deliver', label: 'Đã giao' })
  })

  it('offers nothing once the delivery is finished', () => {
    expect(nextDriverAction('DELIVERED')).toBeNull()
    expect(nextDriverAction('FAILED')).toBeNull()
    expect(nextDriverAction('CANCELLED')).toBeNull()
  })

  it('lets the driver report a failure only after pickup', () => {
    expect(canReportFailure('ASSIGNED')).toBe(false)
    expect(canReportFailure('PICKED_UP')).toBe(true)
    expect(canReportFailure('IN_TRANSIT')).toBe(true)
    expect(canReportFailure('DELIVERED')).toBe(false)
  })
})

describe('driverActionBody', () => {
  it('keeps the request bodies the backend already accepts', () => {
    expect(driverActionBody('pickup', '')).toEqual({})
    expect(driverActionBody('start-transit', 'gọi trước')).toEqual({ notes: 'gọi trước' })
    expect(driverActionBody('deliver', '')).toEqual({ notes: '', proofOfDelivery: 'Giao qua ứng dụng HUSTgo' })
    expect(driverActionBody('fail', 'x', 'WRONG_ADDRESS')).toEqual({ failureReason: 'WRONG_ADDRESS', notes: 'x' })
  })
})

describe('customer order rules', () => {
  it('allows cancelling only while the order is pending', () => {
    expect(canCancel('PENDING')).toBe(true)
    expect(canCancel('ASSIGNED')).toBe(false)
  })

  it('allows tracking once the driver has picked the parcel up', () => {
    expect(canTrack('ASSIGNED')).toBe(false)
    expect(canTrack('PICKED_UP')).toBe(true)
    expect(canTrack('IN_TRANSIT')).toBe(true)
    expect(canTrack('PENDING')).toBe(false)
    expect(canTrack('DELIVERED')).toBe(false)
  })
})

describe('validateOrderForm', () => {
  const valid = {
    recipientName: ' Nguyen Van B ',
    recipientPhone: '0987654321',
    deliveryAddress: '123 Nguyen Trai, Quan 1',
    notes: '',
    productName: 'Laptop',
    quantity: '2',
    unitPrice: '150000',
  }

  it('builds the request body from a valid form', () => {
    expect(validateOrderForm(valid)).toEqual({
      ok: true,
      body: {
        recipientName: 'Nguyen Van B',
        recipientPhone: '0987654321',
        deliveryAddress: '123 Nguyen Trai, Quan 1',
        notes: undefined,
        items: [{ productName: 'Laptop', quantity: 2, unitPrice: 150000 }],
      },
    })
  })

  it('reports the first missing field', () => {
    expect(validateOrderForm({ ...valid, recipientName: '' })).toEqual({ ok: false, error: 'Vui lòng nhập tên người nhận' })
    expect(validateOrderForm({ ...valid, productName: ' ' })).toEqual({ ok: false, error: 'Vui lòng nhập tên hàng' })
    expect(validateOrderForm({ ...valid, deliveryAddress: '  ' })).toEqual({ ok: false, error: 'Vui lòng nhập địa chỉ giao' })
  })

  it('rejects a phone number that is not 9-11 digits', () => {
    expect(validateOrderForm({ ...valid, recipientPhone: '12ab' })).toEqual({ ok: false, error: 'Số điện thoại phải có 9 đến 11 chữ số' })
  })

  it('rejects a non-positive quantity or price', () => {
    expect(validateOrderForm({ ...valid, quantity: '0' })).toEqual({ ok: false, error: 'Số lượng phải là số nguyên từ 1 trở lên' })
    expect(validateOrderForm({ ...valid, unitPrice: '-5' })).toEqual({ ok: false, error: 'Đơn giá phải lớn hơn 0' })
  })
})
