import {
  GeistMono_500Medium,
  GeistMono_600SemiBold,
} from "@expo-google-fonts/geist-mono"
import {
  Saira_400Regular,
  Saira_500Medium,
  Saira_600SemiBold,
  Saira_700Bold,
  Saira_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/saira"
import * as Notifications from "expo-notifications"
import { DarkTheme, Stack, ThemeProvider, router, type Href } from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { StatusBar } from "expo-status-bar"
import { useEffect } from "react"

import { authClient } from "@/lib/auth-client"
import { UpdateProvider } from "@/lib/updates"
import { colors } from "@/theme"

SplashScreen.preventAutoHideAsync()

// Council notifications also show as a banner while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
})

/** Tapping a notification opens the screen in its data.url. */
function useNotificationTaps(ready: boolean) {
  useEffect(() => {
    if (!ready) return
    function open(notification: Notifications.Notification) {
      const url = notification.request.content.data?.url
      if (typeof url === "string") router.push(url as Href)
    }
    const last = Notifications.getLastNotificationResponse()
    if (last) {
      open(last.notification)
      Notifications.clearLastNotificationResponse()
    }
    const sub = Notifications.addNotificationResponseReceivedListener((response) =>
      open(response.notification)
    )
    return () => sub.remove()
  }, [ready])
}

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.cyan,
    background: colors.room,
    card: colors.room,
    text: colors.text,
    border: colors.line,
  },
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Saira_400Regular,
    Saira_500Medium,
    Saira_600SemiBold,
    Saira_700Bold,
    Saira_800ExtraBold,
    GeistMono_500Medium,
    GeistMono_600SemiBold,
  })
  const { data: session, isPending } = authClient.useSession()
  const ready = fontsLoaded && !isPending

  useEffect(() => {
    if (ready) SplashScreen.hideAsync()
  }, [ready])
  useNotificationTaps(ready)

  if (!ready) return null

  return (
    <UpdateProvider>
      <ThemeProvider value={navTheme}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.room },
            animation: "fade",
          }}
        >
          <Stack.Protected guard={!!session}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!session}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          {/* Reachable signed in or out, e.g. from an "update available" notification. */}
          <Stack.Screen name="update" options={{ animation: "slide_from_bottom" }} />
        </Stack>
      </ThemeProvider>
    </UpdateProvider>
  )
}
