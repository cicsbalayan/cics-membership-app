// One import per weight: the packages' main entry bundles every weight and italic.
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono/500Medium"
import { IBMPlexMono_600SemiBold } from "@expo-google-fonts/ibm-plex-mono/600SemiBold"
import { IBMPlexSans_400Regular } from "@expo-google-fonts/ibm-plex-sans/400Regular"
import { IBMPlexSans_500Medium } from "@expo-google-fonts/ibm-plex-sans/500Medium"
import { IBMPlexSans_600SemiBold } from "@expo-google-fonts/ibm-plex-sans/600SemiBold"
import { IBMPlexSans_700Bold } from "@expo-google-fonts/ibm-plex-sans/700Bold"
import { useFonts } from "expo-font"
import * as Notifications from "expo-notifications"
import { DefaultTheme, Stack, ThemeProvider, router, type Href } from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { StatusBar } from "expo-status-bar"
import { useEffect } from "react"
import { Platform } from "react-native"

import { authClient } from "@/lib/auth-client"
import { FlagsProvider, useFlags } from "@/lib/flags"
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
    // Notification taps only exist on phones; web previews skip them.
    if (!ready || Platform.OS === "web") return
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
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.navy,
    background: colors.canvas,
    card: colors.surface,
    text: colors.text,
    border: colors.line,
  },
}

export default function RootLayout() {
  return (
    <FlagsProvider>
      <UpdateProvider>
        <ThemeProvider value={navTheme}>
          <StatusBar style="dark" />
          <RootStack />
        </ThemeProvider>
      </UpdateProvider>
    </FlagsProvider>
  )
}

function RootStack() {
  const [fontsLoaded] = useFonts({
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
  })
  const { data: session, isPending } = authClient.useSession()
  const { flags, ready: flagsReady } = useFlags()
  const ready = fontsLoaded && !isPending && flagsReady
  // The council's kill switch: nothing but the maintenance screen while it's off.
  const appOn = flags.app.enabled

  useEffect(() => {
    if (ready) SplashScreen.hideAsync()
  }, [ready])
  useNotificationTaps(ready)

  if (!ready) return null

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
        animation: "fade",
      }}
    >
      <Stack.Protected guard={appOn && !!session}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={appOn && !session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!appOn}>
        <Stack.Screen name="maintenance" />
      </Stack.Protected>
      {/* Reachable signed in or out, e.g. from an "update available" notification. */}
      <Stack.Screen name="update" options={{ animation: "slide_from_bottom" }} />
    </Stack>
  )
}
