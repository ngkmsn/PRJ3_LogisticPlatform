import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
} from '@expo-google-fonts/be-vietnam-pro'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState, type ReactNode } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '../auth/AuthContext'
import { BrandSplash } from '../components/BrandSplash'
import { colors } from '../components/ui'

/** Brand splash until the saved session is restored, shown for at least 600 ms. */
function SplashGate({ children }: { children: ReactNode }) {
  const { ready } = useAuth()
  const [minElapsed, setMinElapsed] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), 600)
    return () => clearTimeout(t)
  }, [])
  if (!ready || !minElapsed) return <BrandSplash />
  return <>{children}</>
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
  })
  // Render once fonts are ready or have failed (system font fallback); never block forever.
  const [fontTimeout, setFontTimeout] = useState(false)
  const ready = fontsLoaded || !!fontError || fontTimeout
  useEffect(() => {
    if (ready) return
    const t = setTimeout(() => setFontTimeout(true), 3000)
    return () => clearTimeout(t)
  }, [ready])

  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  )

  if (!ready) return <BrandSplash />

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="dark" />
          <SplashGate>
          <Stack
            screenOptions={{
              headerTintColor: colors.primary,
              headerTitleStyle: { color: colors.text },
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="register" options={{ headerShown: false }} />
            <Stack.Screen name="customer" options={{ headerShown: false }} />
            <Stack.Screen name="driver" options={{ headerShown: false }} />
          </Stack>
          </SplashGate>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
