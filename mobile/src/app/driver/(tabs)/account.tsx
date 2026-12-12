import { useQuery } from '@tanstack/react-query'
import Constants from 'expo-constants'
import { router } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { getMyDriverProfile } from '../../../api/endpoints'
import { useAuth } from '../../../auth/AuthContext'
import { Avatar } from '../../../components/Avatar'
import { GradientHeader } from '../../../components/GradientHeader'
import { Button, Card, ErrorText, Row } from '../../../components/ui'
import { vehicleTypeLabel } from '../../../copy/vi'
import { useLocationSharing } from '../../../features/LocationSharing'
import { color, font, space } from '../../../theme/tokens'

const VERSION = Constants.expoConfig?.version ?? '1.0.0'

export default function DriverAccount() {
  const { user, logout } = useAuth()
  const location = useLocationSharing()
  const profile = useQuery({ queryKey: ['driver-profile'], queryFn: getMyDriverProfile })
  const name = profile.data?.fullName ?? user?.username ?? ''

  return (
    <ScrollView style={local.root} contentContainerStyle={local.content}>
      <GradientHeader style={local.header}>
        <View style={local.avatarRing}>
          <Avatar name={name} size={72} />
        </View>
        <Text style={local.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={local.role}>Tài xế</Text>
      </GradientHeader>

      <View style={local.body}>
        <Card>
          <Text style={local.group}>Thông tin tài khoản</Text>
          <Row label="Tên đăng nhập" value={user?.username ?? '—'} />
          <Row label="Email" value={user?.email ?? '—'} />
          <Row label="Số điện thoại" value={profile.data?.phoneNumber ?? '—'} />
          <Row label="Loại tài khoản" value="Tài xế" />
        </Card>

        <Card>
          <Text style={local.group}>Phương tiện</Text>
          <Row label="Loại xe" value={vehicleTypeLabel(profile.data?.vehicleType)} />
          <Row label="Biển số" value={profile.data?.vehiclePlate || '—'} />
          {profile.isError ? <ErrorText>{profile.error.message}</ErrorText> : null}
        </Card>

        <Button
          title="Đăng xuất"
          icon="log-out-outline"
          variant="danger"
          onPress={async () => {
            location.stop()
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
