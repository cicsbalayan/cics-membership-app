import { Stack } from "expo-router"

import { MembershipProvider } from "@/lib/membership"
import { NotificationsProvider } from "@/lib/notifications"
import { StudyProvider } from "@/lib/study/store"
import { colors } from "@/theme"

export default function AppLayout() {
  return (
    <MembershipProvider>
      <NotificationsProvider>
        <StudyProvider>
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
          {/* The study helper: Classroom assignments and an AI that can use the student's apps. */}
          <Stack.Screen name="study/index" />
          <Stack.Screen name="study/chat" />
          <Stack.Screen name="study/settings" />
          <Stack.Screen name="study/assignment/[id]" />
          {/* Virtual try-on: members only, behind the council's switch. */}
          <Stack.Screen name="tryon" />
        </Stack>
        </StudyProvider>
      </NotificationsProvider>
    </MembershipProvider>
  )
}
