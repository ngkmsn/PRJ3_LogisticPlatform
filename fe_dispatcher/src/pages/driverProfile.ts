import type { DriverMonitoringItem } from '../api/types'

export type DriverProfileState = 'has-profile' | 'missing' | 'unknown'

/**
 * Whether a DRIVER account already has a driver profile. 'unknown' while the driver list is
 * loading or failed, so the page never offers to create a profile that may already exist.
 */
export function driverProfileState(userId: string, drivers: DriverMonitoringItem[] | undefined): DriverProfileState {
  if (!drivers) return 'unknown'
  return drivers.some((d) => d.userId === userId) ? 'has-profile' : 'missing'
}
