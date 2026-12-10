import { Link, router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { useAuth } from '../auth/AuthContext'
import { AuthScreen } from '../components/AuthScreen'
import { Button, colors, ErrorText, Field, Muted } from '../components/ui'
import { ServerSettingsSheet, setChosenServer, useChosenServer } from '../features/ServerSettingsSheet'
import { font } from '../theme/tokens'

export default function RegisterScreen() {
  const { serverUrl, register } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const chosen = useChosenServer()
  const server = chosen ?? serverUrl
  const [sheetOpen, setSheetOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit() {
    setError(null)
    const name = username.trim()
    if (name.length < 3 || name.length > 50) {
      setError('Tên đăng nhập cần từ 3 đến 50 ký tự')
      return
    }
    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự')
      return
    }
    setSubmitting(true)
    try {
      await register(username.trim(), email.trim(), password, server)
      router.replace('/customer')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Đăng ký thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <AuthScreen onGear={() => setSheetOpen(true)}>
        <Text style={local.heading}>Đăng ký</Text>
        <Muted>Tài khoản tài xế do điều phối viên cấp.</Muted>
        <Field label="Tên đăng nhập" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Mật khẩu" value={password} onChangeText={setPassword} secure />
        <ErrorText>{error}</ErrorText>
        <Button title="Đăng ký" onPress={onSubmit} loading={submitting} disabled={!username || !email || !password} />
        <Link href="/login" replace style={local.link}>
          Đã có tài khoản? Đăng nhập
        </Link>
      </AuthScreen>
      <ServerSettingsSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        value={server}
        onSave={setChosenServer}
      />
    </>
  )
}

const local = StyleSheet.create({
  heading: { fontSize: 22, fontFamily: font.bold, color: colors.text },
  link: { color: colors.primary, textAlign: 'center', fontSize: 15, fontFamily: font.semibold, paddingVertical: 8 },
})
