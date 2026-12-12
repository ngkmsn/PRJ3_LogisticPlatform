import type { DriverAction } from '../api/endpoints'
import type { AssignmentStatus, CreateOrderBody, OrderStatus } from '../api/types'

// ---- Driver delivery flow ----

const NEXT_ACTION: Partial<Record<AssignmentStatus, { action: DriverAction; label: string }>> = {
  ASSIGNED: { action: 'pickup', label: 'Đã lấy hàng' },
  PICKED_UP: { action: 'start-transit', label: 'Bắt đầu giao' },
  IN_TRANSIT: { action: 'deliver', label: 'Đã giao' },
}

/** The single forward step a driver can take for an assignment, or null when finished. */
export function nextDriverAction(status: AssignmentStatus): { action: DriverAction; label: string } | null {
  return NEXT_ACTION[status] ?? null
}

/** Request body for a driver step; same shapes the order screen has always sent. */
export function driverActionBody(action: DriverAction, notes: string, failureReason?: string): Record<string, string> {
  if (action === 'fail') return { failureReason: failureReason ?? '', notes }
  // Stored by the backend as the proof-of-delivery text, not shown in the app.
  if (action === 'deliver') return { notes, proofOfDelivery: 'Giao qua ứng dụng HUSTgo' }
  return notes ? { notes } : {}
}

/** A failed delivery can be reported once the parcel is picked up. */
export function canReportFailure(status: AssignmentStatus): boolean {
  return status === 'PICKED_UP' || status === 'IN_TRANSIT'
}

// ---- Customer order rules ----

export function canCancel(status: OrderStatus): boolean {
  return status === 'PENDING'
}

/** Spec §6: "Theo dõi tài xế" only once the parcel is picked up or on its way. */
export function canTrack(status: OrderStatus): boolean {
  return status === 'PICKED_UP' || status === 'IN_TRANSIT'
}

// ---- Create order form ----

export interface OrderFormFields {
  recipientName: string
  recipientPhone: string
  deliveryAddress: string
  notes: string
  productName: string
  quantity: string
  unitPrice: string
}

export type OrderFormResult = { ok: true; body: CreateOrderBody } | { ok: false; error: string }

const REQUIRED: [keyof OrderFormFields, string][] = [
  ['recipientName', 'tên người nhận'],
  ['recipientPhone', 'số điện thoại'],
  ['deliveryAddress', 'địa chỉ giao'],
  ['productName', 'tên hàng'],
]

export function validateOrderForm(fields: OrderFormFields): OrderFormResult {
  for (const [key, label] of REQUIRED) {
    if (fields[key].trim() === '') return { ok: false, error: `Vui lòng nhập ${label}` }
  }
  const phone = fields.recipientPhone.replace(/[\s.-]/g, '')
  if (!/^\+?\d{9,11}$/.test(phone)) return { ok: false, error: 'Số điện thoại phải có 9 đến 11 chữ số' }

  const quantity = Number(fields.quantity)
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, error: 'Số lượng phải là số nguyên từ 1 trở lên' }
  }
  const unitPrice = Number(fields.unitPrice.replace(/[,\s]/g, ''))
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) return { ok: false, error: 'Đơn giá phải lớn hơn 0' }

  return {
    ok: true,
    body: {
      recipientName: fields.recipientName.trim(),
      recipientPhone: phone,
      deliveryAddress: fields.deliveryAddress.trim(),
      notes: fields.notes.trim() || undefined,
      items: [{ productName: fields.productName.trim(), quantity, unitPrice }],
    },
  }
}
