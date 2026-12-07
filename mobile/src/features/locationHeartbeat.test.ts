import { HEARTBEAT_MS, heartbeatCoords, heartbeatDue } from './locationHeartbeat'

describe('heartbeatDue', () => {
  const t0 = 1_000_000

  it('waits while a recent position was sent', () => {
    expect(heartbeatDue(t0, t0 + HEARTBEAT_MS - 1)).toBe(false)
  })

  it('fires once a full interval passed without a send', () => {
    expect(heartbeatDue(t0, t0 + HEARTBEAT_MS)).toBe(true)
    expect(heartbeatDue(t0, t0 + 10 * HEARTBEAT_MS)).toBe(true)
  })

  it('never fires before anything was sent, since there is no position to repeat', () => {
    expect(heartbeatDue(0, t0)).toBe(false)
  })

  it('stays well inside the 30 minute freshness window used by the backend', () => {
    expect(HEARTBEAT_MS).toBeLessThan(5 * 60_000)
  })
})

describe('heartbeatCoords', () => {
  it('repeats the position but drops movement, because the driver is standing still', () => {
    const coords = { latitude: 10.77, longitude: 106.7, accuracy: 12, altitude: null, altitudeAccuracy: null, heading: 90, speed: 8 }
    expect(heartbeatCoords(coords)).toEqual({ ...coords, heading: null, speed: null })
  })
})
