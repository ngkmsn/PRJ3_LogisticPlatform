import type { Role } from '../api/types'

export const MOBILE_ROLE_ERROR = 'Tài khoản này không dùng được ứng dụng di động. Nhân viên điều hành vui lòng dùng bản máy tính.'

export function isMobileRole(role: Role): boolean {
  return role === 'CUSTOMER' || role === 'DRIVER'
}

export function homeRouteFor(role: Role): '/customer' | '/driver' {
  return role === 'DRIVER' ? '/driver' : '/customer'
}
