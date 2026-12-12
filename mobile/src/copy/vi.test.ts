import {
  ASSIGNMENT_STATUS_LABEL,
  failureReasonLabel,
  formatMoney,
  formatShortMoney,
  formatTime,
  statusLabel,
  vehicleTypeLabel,
} from './vi'

describe('vi copy and formats', () => {
  it('formats money with dot separators', () => {
    expect(formatMoney(170000)).toBe('170.000 ₫')
    expect(formatMoney(1250000)).toBe('1.250.000 ₫')
    expect(formatMoney(0)).toBe('0 ₫')
    expect(formatMoney(null)).toBe('—')
  })

  it('formats local time as HH:mm · dd/MM', () => {
    expect(formatTime(new Date(2026, 11, 9, 14, 5).toISOString())).toBe('14:05 · 09/12')
    expect(formatTime(null)).toBe('—')
  })

  it('labels statuses', () => {
    expect(statusLabel('CONFIRMED', 'order', { redelivering: true })).toBe('Đang sắp xếp giao lại')
    expect(statusLabel('CONFIRMED', 'order')).toBe('Đã xác nhận')
    expect(statusLabel('FAILED', 'assignment')).toBe('Giao thất bại')
    expect(statusLabel('WEIRD', 'order')).toBe('Không rõ')
    expect(Object.values(ASSIGNMENT_STATUS_LABEL).every((l) => l.length > 0)).toBe(true)
  })

  it('labels failure reasons', () => {
    expect(failureReasonLabel('WRONG_ADDRESS')).toBe('Sai địa chỉ')
    expect(failureReasonLabel('X')).toBe('Lý do khác')
    expect(failureReasonLabel(null)).toBe('')
  })

  it('shortens money', () => {
    expect(formatShortMoney(520000)).toBe('520K')
    expect(formatShortMoney(1250000)).toBe('1,2Tr')
  })
})

describe('vehicleTypeLabel', () => {
  it('names known vehicle codes in Vietnamese and keeps free text', () => {
    expect(vehicleTypeLabel('MOTORBIKE')).toBe('Xe máy')
    expect(vehicleTypeLabel('motorcycle')).toBe('Xe máy')
    expect(vehicleTypeLabel('TRUCK')).toBe('Xe tải')
    expect(vehicleTypeLabel('Honda Wave')).toBe('Honda Wave')
    expect(vehicleTypeLabel('SPACESHIP')).toBe('Khác')
    expect(vehicleTypeLabel(null)).toBe('—')
  })
})
