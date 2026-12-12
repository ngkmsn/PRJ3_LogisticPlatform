import { Tabs } from 'expo-router'
import { tabIcon } from '../../../components/tabIcon'
import { colors } from '../../../components/ui'
import { font } from '../../../theme/tokens'

export default function CustomerTabs() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11 },
        tabBarStyle: { borderTopColor: colors.border },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text, fontFamily: font.bold },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Trang chủ', headerShown: false, tabBarIcon: tabIcon('home-outline', 'home') }}
      />
      <Tabs.Screen name="orders" options={{ title: 'Đơn hàng', tabBarIcon: tabIcon('receipt-outline', 'receipt') }} />
      <Tabs.Screen
        name="account"
        options={{ title: 'Tài khoản', headerShown: false, tabBarIcon: tabIcon('person-outline', 'person') }}
      />
    </Tabs>
  )
}
