import Ionicons from '@expo/vector-icons/Ionicons'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { color, font, radius, shadow, space } from '../theme/tokens'
import { GradientHeader } from './GradientHeader'
import { Logo } from './Logo'

/** Shared sign-in / registration layout: gradient brand header with the server gear, white floating card. */
export function AuthScreen({ onGear, children }: { onGear: () => void; children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={local.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={local.content}>
        <GradientHeader style={local.header}>
          <View style={local.top}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cài đặt máy chủ"
              hitSlop={10}
              onPress={onGear}
              style={local.gear}
            >
              <Ionicons name="settings-outline" size={22} color="#FFFFFF" />
            </Pressable>
          </View>
          <Logo size="lg" tone="light" />
          <Text style={local.slogan}>Giao nhanh, đúng hẹn</Text>
        </GradientHeader>
        <View style={local.card}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1, paddingBottom: 40 },
  header: { paddingBottom: 56 },
  top: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 },
  gear: { padding: 4 },
  slogan: { color: '#C9DAFF', fontSize: 15, fontFamily: font.medium, marginTop: 8 },
  card: {
    marginHorizontal: space.lg,
    marginTop: -36,
    backgroundColor: color.card,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.md,
    ...shadow.card,
  },
})
