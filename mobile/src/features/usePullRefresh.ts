import { useCallback, useState } from 'react'

/**
 * Pull-to-refresh state that only reflects a refresh the user started.
 *
 * Binding `RefreshControl.refreshing` to a query's `isRefetching` makes the spinner (and the
 * content offset it adds on iOS) appear on every background poll. This keeps the spinner for the
 * user's own pull and lets polling stay silent.
 */
export function usePullRefresh(refresh: () => Promise<unknown> | void) {
  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = useCallback(() => {
    setRefreshing(true)
    Promise.resolve(refresh())
      .catch(() => undefined)
      .finally(() => setRefreshing(false))
  }, [refresh])
  return { refreshing, onRefresh }
}
