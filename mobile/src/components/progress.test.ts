import { orderProgress } from './progress'

describe('orderProgress', () => {
  it.each([
    ['PENDING', 0.15],
    ['CONFIRMED', 0.25],
    ['ASSIGNED', 0.4],
    ['PICKED_UP', 0.6],
    ['IN_TRANSIT', 0.8],
    ['DELIVERED', 1],
    ['CANCELLED', 0],
  ] as const)('%s → %d', (status, expected) => {
    expect(orderProgress(status)).toBe(expected)
  })
})
