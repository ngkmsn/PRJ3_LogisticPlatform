import Constants from 'expo-constants'
import { router } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useAuth } from '../../../auth/AuthContext'
import { Avatar } from '../../../components/Avatar'
import { GradientHeader } from '../../../components/GradientHeader'
import { Button, Card, Row } from '../../../components/ui'
import { color, font, space } from '../../../theme/tokens'

const VERSION = Constants.expoConfig?.version ?? '1.0.0'

export default function CustomerAccount() {
  const { user, logout } = useAuth()
  const name = user?.username ?? ''

  return (
    <ScrollView style={local.root} contentContainerStyle={local.content}>
      <GradientHeader style={local.header}>
        <View style={local.avatarRing}>
          <Avatar name={name} size={72} />
        </View>
        <Text style={local.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={local.role}>Khách hàng</Text>
      </GradientHeader>

      <View style={local.body}>
        <Card>
          <Text style={local.group}>Thông tin tài khoản</Text>
          <Row label="Tên đăng nhập" value={user?.username ?? '—'} />
          <Row label="Email" value={user?.email ?? '—'} />
          <Row label="Loại tài khoản" value="Khách hàng" />
        </Card>

        <Button
          title="Đăng xuất"
          icon="log-out-outline"
          variant="danger"
          onPress={async () => {
            await logout()
            router.replace('/login')
          }}
        />

        <Text style={local.version}>HUSTgo phiên bản {VERSION}</Text>
      </View>
    </ScrollView>
  )
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  content: { paddingBottom: 40 },
  header: { alignItems: 'center', gap: space.xs },
  avatarRing: { padding: 3, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.35)', marginBottom: space.sm },
  name: { color: '#FFFFFF', fontSize: 20, fontFamily: font.bold },
  role: { color: '#C9DAFF', fontSize: 14, fontFamily: font.medium },
  body: { padding: space.lg, gap: space.md },
  group: { fontSize: 13, fontFamily: font.semibold, color: color.muted },
  version: { textAlign: 'center', color: color.muted, fontSize: 13, fontFamily: font.regular, marginTop: space.lg },
})
