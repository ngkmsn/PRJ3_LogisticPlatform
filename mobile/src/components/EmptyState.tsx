import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, Text, View } from 'react-native'
import { color, font, space } from '../theme/tokens'
import type { IoniconName } from './tabIcon'
import { Button } from './ui'

/** Centered icon + message for empty lists, with an optional call to action. */
export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: IoniconName
  title: string
  message?: string
  action?: { label: string; onPress: () => void }
}) {
  return (
    <View style={local.wrap}>
      <View style={local.iconCircle}>
        <Ionicons name={icon} size={32} color={color.primary} />
      </View>
      <Text style={local.title}>{title}</Text>
      {message ? <Text style={local.message}>{message}</Text> : null}
      {action ? (
        <View style={local.action}>
          <Button title={action.label} onPress={action.onPress} variant="secondary" />
        </View>
      ) : null}
    </View>
  )
}

const local = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xxl, gap: space.sm },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: color.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  title: { fontSize: 16, fontFamily: font.semibold, color: color.text, textAlign: 'center' },
  message: { fontSize: 14, fontFamily: font.regular, color: color.muted, textAlign: 'center', lineHeight: 20 },
  action: { marginTop: space.md, alignSelf: 'stretch' },
})
