import { localizeApiMessage } from './localizeApiMessage'

describe('localizeApiMessage', () => {
  it('maps known backend messages to Vietnamese', () => {
    expect(localizeApiMessage('No GPS location recorded for the assigned driver yet', 404)).toBe('Tài xế chưa gửi vị trí')
    expect(localizeApiMessage('Invalid username or password', 401)).toBe('Sai tên đăng nhập hoặc mật khẩu.')
    expect(localizeApiMessage("Username 'abc' is already taken", 409)).toBe('Tên đăng nhập đã được sử dụng.')
    expect(localizeApiMessage("Order not found with identifier: 12", 404)).toBe('Không tìm thấy đơn hàng.')
    expect(localizeApiMessage('Order is not in a trackable state: Order has already been delivered', 409)).toBe(
      'Đơn đã giao xong, không còn theo dõi được.',
    )
    expect(localizeApiMessage('Access denied: You do not own this order', 403)).toBe('Bạn không có quyền thực hiện thao tác này.')
  })

  it('maps register validation messages per field', () => {
    expect(localizeApiMessage('Username must be between 3 and 50 characters', 400)).toBe('Tên đăng nhập cần từ 3 đến 50 ký tự.')
    expect(localizeApiMessage('Email format is invalid', 400)).toBe('Email không hợp lệ.')
    expect(localizeApiMessage('Password must be at least 6 characters', 400)).toBe('Mật khẩu phải có ít nhất 6 ký tự.')
  })

  it('does not treat unrelated messages containing "token" as an expired session', () => {
    expect(localizeApiMessage('Something about a token happened', 500)).toBe('Có lỗi xảy ra (mã 500).')
    expect(localizeApiMessage('Invalid token', 401)).toBe('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.')
  })

  it('keeps messages that are already Vietnamese', () => {
    expect(localizeApiMessage('Không tìm thấy đơn', 404)).toBe('Không tìm thấy đơn')
  })

  it('falls back to a Vietnamese status message for unknown English text', () => {
    expect(localizeApiMessage('Something odd happened', 500)).toBe('Có lỗi xảy ra (mã 500).')
    expect(localizeApiMessage('Bad gateway', 502)).toBe('Hệ thống đang bận, vui lòng thử lại sau ít phút.')
    expect(localizeApiMessage('', 400)).toBe('Có lỗi xảy ra (mã 400).')
    expect(localizeApiMessage(undefined, 503)).toBe('Hệ thống đang bận, vui lòng thử lại sau ít phút.')
  })
})
