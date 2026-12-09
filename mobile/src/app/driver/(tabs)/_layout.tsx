import { Tabs } from 'expo-router'
import { tabIcon } from '../../../components/tabIcon'
import { colors } from '../../../components/ui'
import { font } from '../../../theme/tokens'

export default function DriverTabs() {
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
        options={{ title: 'Chuyến', headerShown: false, tabBarIcon: tabIcon('bicycle-outline', 'bicycle') }}
      />
      <Tabs.Screen name="history" options={{ title: 'Lịch sử', tabBarIcon: tabIcon('time-outline', 'time') }} />
      <Tabs.Screen name="stats" options={{ title: 'Thống kê', tabBarIcon: tabIcon('stats-chart-outline', 'stats-chart') }} />
      <Tabs.Screen
        name="account"
        options={{ title: 'Tôi', headerShown: false, tabBarIcon: tabIcon('person-outline', 'person') }}
      />
    </Tabs>
  )
}
