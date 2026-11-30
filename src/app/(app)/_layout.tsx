import { Stack } from "expo-router"

import { MembershipProvider } from "@/lib/membership"
import { NotificationsProvider } from "@/lib/notifications"
import { colors } from "@/theme"

export default function AppLayout() {
  return (
    <MembershipProvider>
      <NotificationsProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
            animation: "slide_from_right",
          }}
        >
          {/* Home, services, digital ID, inbox and profile, with the bottom navigation. */}
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="apply" />
          <Stack.Screen name="service/[id]" />
          <Stack.Screen name="faqs" />
          <Stack.Screen name="payments" />
        </Stack>
      </NotificationsProvider>
    </MembershipProvider>
  )
}
