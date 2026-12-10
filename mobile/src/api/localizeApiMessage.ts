/** Vietnamese-only letters; a message with none of them is treated as English. */
const VI_CHARS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i

/** Shown on the customer track screen as a waiting state, not an error. */
export const NO_GPS_MESSAGE = 'Tài xế chưa gửi vị trí'

const KNOWN: [RegExp, string][] = [
  [/^No GPS location recorded/i, NO_GPS_MESSAGE],
  [/GPS location is stale/i, 'Vị trí tài xế đã cũ, chưa được cập nhật gần đây.'],
  [/not in a trackable state.*(No driver|Driver has not been assigned)/i, 'Đơn chưa có tài xế nhận.'],
  [/not in a trackable state.*already been delivered/i, 'Đơn đã giao xong, không còn theo dõi được.'],
  [/not in a trackable state.*cancelled/i, 'Đơn đã bị hủy, không còn theo dõi được.'],
  [/not in a trackable state.*failed/i, 'Giao đơn không thành công, không còn theo dõi được.'],
  [/not in a trackable state/i, 'Đơn hiện chưa theo dõi được.'],
  [/^Username must be between/i, 'Tên đăng nhập cần từ 3 đến 50 ký tự.'],
  [/^Email format is invalid/i, 'Email không hợp lệ.'],
  [/^Password must be at least/i, 'Mật khẩu phải có ít nhất 6 ký tự.'],
  [/^Invalid username or password/i, 'Sai tên đăng nhập hoặc mật khẩu.'],
  [/^User account is .* cannot log in/i, 'Tài khoản hiện không thể đăng nhập.'],
  [/^Username .* is already taken/i, 'Tên đăng nhập đã được sử dụng.'],
  [/^Email .* is already registered/i, 'Email đã được đăng ký.'],
  [/^Driver license number .* already registered/i, 'Số bằng lái đã được đăng ký.'],
  [/^Order not found/i, 'Không tìm thấy đơn hàng.'],
  [/^User not found/i, 'Không tìm thấy người dùng.'],
  [/^Driver not found/i, 'Không tìm thấy hồ sơ tài xế.'],
  [/^Order is already cancelled/i, 'Đơn đã được hủy trước đó.'],
  [/^Order cannot be cancelled/i, 'Đơn ở trạng thái này không thể hủy.'],
  [/^Cannot (confirm|start|report)/i, 'Đơn không ở trạng thái phù hợp cho thao tác này.'],
  [/^Order must contain at least one item/i, 'Đơn hàng cần có ít nhất một sản phẩm.'],
  [/^Failure reason must/i, 'Lý do giao thất bại cần có ít nhất 3 ký tự.'],
  [/^Stale GPS location/i, 'Vị trí GPS đã cũ.'],
  [/^Location timestamp cannot be in the future/i, 'Thời gian của vị trí không hợp lệ.'],
  [/^(Latitude|Longitude|Accuracy|Speed|Bearing)\b/i, 'Dữ liệu vị trí không hợp lệ.'],
  [/^Driver profile already exists/i, 'Hồ sơ tài xế đã tồn tại.'],
  [/^Only drivers have driver profiles/i, 'Chỉ tài xế mới có hồ sơ tài xế.'],
  [/^(JWT|Invalid|Expired|Missing|Unauthorized)\b.*(token|authorization)|^Authorization header/i, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'],
  [/^Access denied|^Insufficient/i, 'Bạn không có quyền thực hiện thao tác này.'],
  [/is required$|must not be blank|must be greater than|^Validation error/i, 'Thông tin chưa hợp lệ, vui lòng kiểm tra lại.'],
]

/** The message a user sees for a failed call: Vietnamese from the backend is kept, English is mapped or replaced. */
export function localizeApiMessage(message: string | null | undefined, status: number): string {
  const text = message?.trim()
  if (text) {
    for (const [pattern, vi] of KNOWN) if (pattern.test(text)) return vi
    if (VI_CHARS.test(text)) return text
  }
  const busy = status === 502 || status === 503 || status === 504
  return busy ? 'Hệ thống đang bận, vui lòng thử lại sau ít phút.' : `Có lỗi xảy ra (mã ${status}).`
}
