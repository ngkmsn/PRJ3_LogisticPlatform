import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import type { Paged } from '../api/types'
import { color } from '../theme/tokens'
import { EmptyState } from './EmptyState'
import { uniqueByKey } from './paging'
import { SkeletonList } from './Skeleton'
import type { IoniconName } from './tabIcon'
import { ErrorText, Muted, styles } from './ui'
import { usePullRefresh } from '../features/usePullRefresh'

// Pure helpers live in ./paging so tests can import them without native modules.
export { nextPageParam, uniqueByKey } from './paging'

/** Infinite-scroll list over a paged endpoint: loads the next page near the bottom, pull to refresh. */
export function PagedList<T>({
  query,
  renderItem,
  keyExtractor,
  noun,
  nounPlural = `${noun}s`,
  emptyText,
  emptyIcon = 'file-tray-outline',
  emptyAction,
}: {
  query: UseInfiniteQueryResult<InfiniteData<Paged<T>, unknown>>
  renderItem: (item: T) => ReactElement
  keyExtractor: (item: T) => string
  /** Singular noun for the count line, e.g. "order" → "12 orders". */
  noun: string
  nounPlural?: string
  emptyText: string
  emptyIcon?: IoniconName
  /** Optional call to action on the empty state, e.g. "Tạo đơn đầu tiên". */
  emptyAction?: { label: string; onPress: () => void }
}) {
  const pull = usePullRefresh(() => query.refetch())
  if (query.isPending) return <SkeletonList count={4} />
  if (query.isError) {
    return (
      <View style={{ padding: 16 }}>
        <ErrorText>{query.error.message}</ErrorText>
      </View>
    )
  }

  const items = uniqueByKey(query.data.pages.map((p) => p.content), keyExtractor)
  const total = query.data.pages[0]?.totalElements ?? 0

  return (
    <FlatList
      data={items}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => renderItem(item)}
      contentContainerStyle={local.list}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        items.length > 0 ? <Muted>{total === 1 ? `1 ${noun}` : `${total} ${nounPlural}`}</Muted> : undefined
      }
      ListEmptyComponent={<EmptyState icon={emptyIcon} title={emptyText} action={emptyAction} />}
      ListFooterComponent={
        query.isFetchingNextPage ? (
          <ActivityIndicator color={color.primary} style={{ marginVertical: 16 }} />
        ) : items.length > 0 && !query.hasNextPage ? (
          <Text style={[styles.muted, local.end]}>Đã hiển thị tất cả</Text>
        ) : undefined
      }
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage()
      }}
      refreshControl={
        <RefreshControl tintColor={color.primary} refreshing={pull.refreshing} onRefresh={pull.onRefresh} />
      }
    />
  )
}

function Separator() {
  return <View style={{ height: 12 }} />
}

const local = StyleSheet.create({
  list: { padding: 16, paddingTop: 4 },
  end: { textAlign: 'center', marginVertical: 16 },
})
