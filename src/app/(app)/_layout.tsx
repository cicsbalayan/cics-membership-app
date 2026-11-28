import { Stack } from "expo-router"

import { MembershipProvider } from "@/lib/membership"
import { colors } from "@/theme"

export default function AppLayout() {
  return (
    <MembershipProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.room },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="apply" />
        <Stack.Screen name="card" />
        <Stack.Screen name="profile" />
      </Stack>
    </MembershipProvider>
  )
}
