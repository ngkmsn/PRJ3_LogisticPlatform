import { nextPageParam, uniqueByKey } from './PagedList'

describe('uniqueByKey', () => {
  it('drops an item repeated at the top of the next page after the list shifted', () => {
    const page0 = [{ id: 'a' }, { id: 'b' }]
    const page1 = [{ id: 'b' }, { id: 'c' }]
    expect(uniqueByKey([page0, page1], (x) => x.id).map((x) => x.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('nextPageParam', () => {
  it('returns the next page until the last one', () => {
    expect(nextPageParam({ content: [], page: 0, size: 10, totalElements: 15, totalPages: 2 } as never)).toBe(1)
    expect(nextPageParam({ content: [], page: 1, size: 10, totalElements: 15, totalPages: 2 } as never)).toBeUndefined()
  })
})
