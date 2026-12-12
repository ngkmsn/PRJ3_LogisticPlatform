import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { color, font } from '../theme/tokens'
import { Logo } from './Logo'

/** Full-screen navy splash shown while fonts load and the saved session is restored. */
export function BrandSplash() {
  return (
    <View style={local.root}>
      <Logo size="lg" tone="light" />
      <Text style={local.slogan}>Giao nhanh, đúng hẹn</Text>
      <ActivityIndicator color="#FFFFFF" style={local.spinner} />
    </View>
  )
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.primaryDark, alignItems: 'center', justifyContent: 'center', gap: 10 },
  slogan: { color: '#C9DAFF', fontSize: 15, fontFamily: font.medium },
  spinner: { marginTop: 24 },
})
