import { Tabs } from "expo-router/tabs"

import { TabBar } from "@/components/tab-bar"
import { useNotifications } from "@/lib/notifications"
import { colors } from "@/theme"

export default function TabsLayout() {
  const { unread } = useNotifications()
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "fade",
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="services" options={{ title: "Services" }} />
      <Tabs.Screen name="card" options={{ title: "ID", tabBarAccessibilityLabel: "Digital ID" }} />
      <Tabs.Screen
        name="notifications"
        options={{
          title: "Inbox",
          tabBarBadge: unread > 0 ? (unread > 9 ? "9+" : unread) : undefined,
        }}
      />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  )
}
