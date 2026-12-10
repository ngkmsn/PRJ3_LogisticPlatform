import type { AssignmentStatus, OrderStatus } from '../api/types'

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Đang tìm tài xế',
  CONFIRMED: 'Đã xác nhận',
  ASSIGNED: 'Đã có tài xế',
  PICKED_UP: 'Đã lấy hàng',
  IN_TRANSIT: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
}

export const ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string> = {
  PENDING: 'Đang chờ',
  SEARCHING_DRIVER: 'Đang tìm tài xế',
  ASSIGNED: 'Chờ lấy hàng',
  PICKED_UP: 'Đã lấy hàng',
  IN_TRANSIT: 'Đang giao',
  DELIVERED: 'Đã giao',
  UNASSIGNED: 'Chưa phân công',
  CANCELLED: 'Đã hủy',
  FAILED: 'Giao thất bại',
}

export function statusLabel(
  status: string,
  kind: 'order' | 'assignment',
  opts?: { redelivering?: boolean },
): string {
  if (kind === 'order' && status === 'CONFIRMED' && opts?.redelivering) return 'Đang sắp xếp giao lại'
  const table: Record<string, string> = kind === 'order' ? ORDER_STATUS_LABEL : ASSIGNMENT_STATUS_LABEL
  return Object.prototype.hasOwnProperty.call(table, status) ? table[status] : 'Không rõ'
}

export const FAILURE_REASONS: { code: string; label: string }[] = [
  { code: 'CUSTOMER_UNAVAILABLE', label: 'Khách không nghe máy / vắng nhà' },
  { code: 'WRONG_ADDRESS', label: 'Sai địa chỉ' },
  { code: 'CUSTOMER_REFUSED', label: 'Khách từ chối nhận' },
  { code: 'DAMAGED_PACKAGE', label: 'Hàng bị hư hỏng' },
]

export function failureReasonLabel(code?: string | null): string {
  if (!code) return ''
  return FAILURE_REASONS.find((r) => r.code === code)?.label ?? 'Lý do khác'
}

/** "170.000 ₫". Hand-rolled: Hermes may lack vi-VN Intl data. */
export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  const rounded = Math.round(value)
  const digits = Math.abs(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${rounded < 0 ? '-' : ''}${digits} ₫`
}

/** "HH:mm · dd/MM" in local time. */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())} · ${p(d.getDate())}/${p(d.getMonth() + 1)}`
}

/** "520K" / "1,2Tr" for stat tiles (truncates, never rounds up). */
export function formatShortMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  if (value >= 1_000_000) {
    const tenths = Math.floor(value / 100_000) / 10
    return `${String(tenths).replace('.', ',')}Tr`
  }
  if (value >= 1_000) return `${Math.floor(value / 1_000)}K`
  return String(Math.round(value))
}

const VEHICLE_TYPE_LABEL: Record<string, string> = {
  MOTORBIKE: 'Xe máy',
  MOTORCYCLE: 'Xe máy',
  SCOOTER: 'Xe máy',
  BICYCLE: 'Xe đạp',
  CAR: 'Ô tô',
  VAN: 'Xe tải nhỏ',
  TRUCK: 'Xe tải',
}

/** Vehicle codes from the driver profile in Vietnamese; free text (e.g. "Honda Wave") is kept as typed. */
export function vehicleTypeLabel(type: string | null | undefined): string {
  const value = type?.trim()
  if (!value) return '—'
  const known = VEHICLE_TYPE_LABEL[value.toUpperCase()]
  if (known) return known
  return /^[A-Z_]+$/.test(value) ? 'Khác' : value
}
