import Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps } from 'react'
import type { ColorValue } from 'react-native'

/** Any Ionicons glyph name. */
export type IoniconName = ComponentProps<typeof Ionicons>['name']

/** Tab bar icon that switches to the filled glyph when the tab is selected. */
export function tabIcon(name: IoniconName, focusedName: IoniconName) {
  return function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? focusedName : name} size={focused ? size + 1 : size} color={color as string} />
  }
}
