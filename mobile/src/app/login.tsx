import { Link, Redirect, router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { useAuth } from '../auth/AuthContext'
import { homeRouteFor } from '../auth/roles'
import { AuthScreen } from '../components/AuthScreen'
import { Button, colors, ErrorText, Field } from '../components/ui'
import { ServerSettingsSheet, setChosenServer, useChosenServer } from '../features/ServerSettingsSheet'
import { font } from '../theme/tokens'

export default function LoginScreen() {
  const { ready, user, serverUrl, login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  // The saved server loads asynchronously; a server chosen in the gear sheet overrides it.
  const chosen = useChosenServer()
  const server = chosen ?? serverUrl
  const [sheetOpen, setSheetOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (ready && user) return <Redirect href={homeRouteFor(user.role)} />

  async function onSubmit() {
    setError(null)
    setSubmitting(true)
    try {
      const signedIn = await login(username.trim(), password, server)
      router.replace(homeRouteFor(signedIn.role))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Đăng nhập thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <AuthScreen onGear={() => setSheetOpen(true)}>
        <Text style={local.heading}>Đăng nhập</Text>
        <Field label="Tên đăng nhập" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
        <Field label="Mật khẩu" value={password} onChangeText={setPassword} secure />
        <ErrorText>{error}</ErrorText>
        <Button title="Đăng nhập" onPress={onSubmit} loading={submitting} disabled={!username || !password} />
        <Link href="/register" style={local.link}>
          Chưa có tài khoản? Đăng ký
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
