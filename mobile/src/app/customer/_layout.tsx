import { Stack } from 'expo-router'
import { RoleGate } from '../../components/RoleGate'
import { colors } from '../../components/ui'
import { font } from '../../theme/tokens'

export default function CustomerLayout() {
  return (
    <RoleGate role="CUSTOMER">
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text, fontFamily: font.bold },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Quay lại' }} />
        <Stack.Screen name="new" options={{ title: 'Tạo đơn giao hàng', presentation: 'modal' }} />
        <Stack.Screen name="order/[id]" options={{ title: 'Chi tiết đơn' }} />
        <Stack.Screen name="track/[id]" options={{ title: 'Theo dõi tài xế' }} />
      </Stack>
    </RoleGate>
  )
}
