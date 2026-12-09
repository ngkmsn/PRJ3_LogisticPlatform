import type { Paged } from '../api/types'

/** Next page index for a Spring-style page, or undefined on the last page. */
export function nextPageParam(last: Paged<unknown>): number | undefined {
  return last.page + 1 < last.totalPages ? last.page + 1 : undefined
}

/**
 * Items of all loaded pages, first copy of each key kept. Offset pages shift when a new item is
 * created while the user scrolls, so the next page can repeat the last item of the previous one.
 */
export function uniqueByKey<T>(pages: T[][], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>()
  return pages.flat().filter((item) => {
    const key = keyOf(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
