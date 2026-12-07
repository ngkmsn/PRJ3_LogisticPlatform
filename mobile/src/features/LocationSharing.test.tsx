import { act, renderHook } from '@testing-library/react-native'
import * as Location from 'expo-location'
import { sendLocation } from '../api/endpoints'
import { LocationSharingProvider, useLocationSharing } from './LocationSharing'

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}))

jest.mock('../api/endpoints', () => ({
  sendLocation: jest.fn(),
}))

const mockedLocation = Location as jest.Mocked<typeof Location>
const mockedSend = sendLocation as jest.MockedFunction<typeof sendLocation>

const parked = {
  latitude: 10.7769,
  longitude: 106.7009,
  accuracy: 10,
  altitude: null,
  altitudeAccuracy: null,
  heading: 45,
  speed: 3,
}

const mounted: { unmount(): unknown }[] = []

async function startSharing() {
  // RNTL 14 renders asynchronously.
  const hook = await renderHook(() => useLocationSharing(), { wrapper: LocationSharingProvider })
  mounted.push(hook)
  await act(async () => {
    await hook.result.current.start()
  })
  return hook
}

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  mockedLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' } as never)
  // The watch never fires: the driver is standing still.
  mockedLocation.watchPositionAsync.mockResolvedValue({ remove: jest.fn() } as never)
  mockedLocation.getCurrentPositionAsync.mockResolvedValue({ coords: parked, timestamp: Date.now() } as never)
  mockedSend.mockResolvedValue(undefined)
})

afterEach(async () => {
  // Unmount inside act so the provider's cleanup (stopping the heartbeat) runs before the next test.
  await act(async () => {
    mounted.splice(0).forEach((hook) => hook.unmount())
  })
  jest.useRealTimers()
})

describe('LocationSharingProvider heartbeat', () => {
  it('re-sends the last position every minute while the driver stands still', async () => {
    const { result } = await startSharing()
    expect(result.current.sharing).toBe(true)
    expect(mockedSend).toHaveBeenCalledTimes(1)

    await act(async () => {
      await jest.advanceTimersByTimeAsync(45_000)
    })
    expect(mockedSend).toHaveBeenCalledTimes(1)

    await act(async () => {
      await jest.advanceTimersByTimeAsync(15_000)
    })
    expect(mockedSend).toHaveBeenCalledTimes(2)
    expect(mockedSend).toHaveBeenLastCalledWith(parked.latitude, parked.longitude, {
      orderId: undefined,
      accuracy: parked.accuracy,
      speed: undefined,
      bearing: undefined,
    })

    await act(async () => {
      await jest.advanceTimersByTimeAsync(10 * 60_000)
    })
    // About one send per minute: 1 at start + 1 at 1 min + 10 more over the next 10 minutes.
    expect(mockedSend).toHaveBeenCalledTimes(12)
  })

  it('stops the heartbeat when sharing stops', async () => {
    const { result } = await startSharing()
    await act(async () => {
      result.current.stop()
    })

    await act(async () => {
      await jest.advanceTimersByTimeAsync(5 * 60_000)
    })
    expect(mockedSend).toHaveBeenCalledTimes(1)
    expect(result.current.sharing).toBe(false)
  })

  it('sends nothing until a first position is known', async () => {
    mockedLocation.getCurrentPositionAsync.mockRejectedValue(new Error('no fix'))
    const { result } = await startSharing()
    expect(result.current.error).toBe('Waiting for a GPS signal…')

    await act(async () => {
      await jest.advanceTimersByTimeAsync(5 * 60_000)
    })
    expect(mockedSend).not.toHaveBeenCalled()
  })
})
