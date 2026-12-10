import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { statusLabel } from '../copy/vi'
import { color, font, radius, shadow, space } from '../theme/tokens'
import type { IoniconName } from './tabIcon'
import { usePullRefresh } from '../features/usePullRefresh'

const noop = () => undefined

export { formatMoney, formatTime as formatDateTime } from '../copy/vi'

/** Legacy name for the HUSTgo color tokens. */
export const colors = color

export function Screen({
  children,
  onRefresh,
}: {
  children: ReactNode
  /** Called on the user's pull; return the refetch promise so the spinner lasts until it settles. */
  onRefresh?: () => Promise<unknown> | void
}) {
  const pull = usePullRefresh(onRefresh ?? noop)
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.screenContent}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        onRefresh ? <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={color.primary} /> : undefined
      }
    >
      {children}
    </ScrollView>
  )
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}>
        {children}
      </Pressable>
    )
  }
  return <View style={[styles.card, style]}>{children}</View>
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

const BUTTON_COLORS: Record<ButtonVariant, { bg: string; fg: string }> = {
  primary: { bg: color.primary, fg: '#FFFFFF' },
  secondary: { bg: color.primarySoft, fg: color.primary },
  danger: { bg: color.dangerSoft, fg: color.danger },
  ghost: { bg: 'transparent', fg: color.primary },
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  haptic = variant === 'primary',
  disabled,
  loading,
}: {
  title: string
  onPress: () => void
  variant?: ButtonVariant
  icon?: IoniconName
  /** Light impact on press; defaults to true for primary buttons. */
  haptic?: boolean
  disabled?: boolean
  loading?: boolean
}) {
  const { bg, fg } = BUTTON_COLORS[variant]
  const inactive = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={() => {
        if (haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
        onPress()
      }}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg },
        inactive && { opacity: 0.5 },
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  )
}

export function Field({ label, secure, ...input }: { label: string; secure?: boolean } & TextInputProps) {
  const [hidden, setHidden] = useState(true)
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, focused && styles.inputFocused]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#A3AAB8"
          style={styles.input}
          {...input}
          secureTextEntry={secure ? hidden : input.secureTextEntry}
          onFocus={(e) => {
            setFocused(true)
            input.onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            input.onBlur?.(e)
          }}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
            hitSlop={10}
            onPress={() => setHidden((h) => !h)}
            style={styles.eye}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={color.muted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <Ionicons name="alert-circle" size={18} color={color.danger} />
      <Text style={styles.errorText}>{children}</Text>
    </View>
  )
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>
}

export function Loading({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={color.primary} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  )
}

const TONES = {
  warning: { fg: color.warning, bg: color.warningSoft },
  primary: { fg: color.primary, bg: color.primarySoft },
  success: { fg: color.success, bg: color.successSoft },
  danger: { fg: color.danger, bg: color.dangerSoft },
  muted: { fg: color.muted, bg: '#EEF0F3' },
}

const STATUS_TONE: Record<string, keyof typeof TONES> = {
  PENDING: 'warning',
  CONFIRMED: 'warning',
  SEARCHING_DRIVER: 'warning',
  ASSIGNED: 'primary',
  PICKED_UP: 'primary',
  IN_TRANSIT: 'primary',
  DELIVERED: 'success',
  FAILED: 'danger',
  CANCELLED: 'muted',
  UNASSIGNED: 'muted',
}

export function StatusBadge({
  status,
  kind,
}: {
  status: string
  kind: 'order' | 'assignment'
}) {
  const tone = TONES[STATUS_TONE[status] ?? 'muted']
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text style={[styles.badgeText, { color: tone.fg }]}>{statusLabel(status, kind)}</Text>
    </View>
  )
}

export function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  )
}

export function SectionTitle({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={action.onPress}>
          <Text style={styles.sectionAction}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  screenContent: { padding: space.lg, gap: space.md, paddingBottom: 40 },
  card: { backgroundColor: color.card, borderRadius: radius.lg, padding: space.lg, gap: space.sm, ...shadow.card },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  button: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  buttonText: { fontSize: 16, fontFamily: font.semibold },
  field: { gap: 6 },
  label: { fontSize: 13, fontFamily: font.semibold, color: color.text },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    backgroundColor: color.card,
  },
  inputFocused: { borderColor: color.primary },
  input: { flex: 1, height: '100%', paddingHorizontal: space.md + 2, fontSize: 16, fontFamily: font.regular, color: color.text },
  eye: { paddingHorizontal: space.md },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: color.dangerSoft,
    padding: space.md,
    borderRadius: radius.sm,
  },
  errorText: { flex: 1, color: color.danger, fontSize: 14, fontFamily: font.medium },
  muted: { color: color.muted, fontSize: 14, fontFamily: font.regular },
  center: { padding: 32, alignItems: 'center', gap: space.sm },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontSize: 12, fontFamily: font.semibold },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingVertical: space.xs },
  rowLabel: { color: color.muted, fontSize: 14, fontFamily: font.regular },
  rowValue: { color: color.text, fontSize: 14, fontFamily: font.medium, flexShrink: 1, textAlign: 'right' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm },
  sectionTitle: { fontSize: 16, fontFamily: font.bold, color: color.text },
  sectionAction: { fontSize: 14, fontFamily: font.semibold, color: color.primary },
})
