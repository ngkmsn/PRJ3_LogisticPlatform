import { describe, expect, it } from 'vitest'
import type { DriverMonitoringItem } from '../api/types'
import { driverProfileState } from './driverProfile'

const driver = (userId: string) => ({ driverId: `drv-${userId}`, userId, fullName: userId }) as DriverMonitoringItem

describe('driverProfileState', () => {
  it('reports an existing profile for a driver account', () => {
    expect(driverProfileState('u1', [driver('u1'), driver('u2')])).toBe('has-profile')
  })

  it('reports a missing profile when no driver belongs to the account', () => {
    expect(driverProfileState('u3', [driver('u1')])).toBe('missing')
  })

  it('is unknown while the driver list is not available', () => {
    expect(driverProfileState('u1', undefined)).toBe('unknown')
  })
})
