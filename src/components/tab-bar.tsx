import * as Haptics from "expo-haptics"
import type { BottomTabBarProps } from "expo-router/tabs"
import type { ComponentType } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { BellIcon, GridIcon, HomeIcon, IdIcon, UserIcon } from "@/components/icons"
import { colors, fonts, shadows } from "@/theme"

const icons: Record<string, ComponentType<{ size?: number; color?: string }>> = {
  index: HomeIcon,
  services: GridIcon,
  card: IdIcon,
  notifications: BellIcon,
  profile: UserIcon,
}

/** The app's bottom navigation. The digital ID sits in the middle as a raised navy key. */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]} role="tablist">
      {state.routes.map((route, index) => {
        const focused = index === state.index
        const { options } = descriptors[route.key]
        const label = typeof options.title === "string" ? options.title : route.name
        const Icon = icons[route.name] ?? GridIcon
        const badge = options.tabBarBadge
        const center = route.name === "card"
        const tint = focused ? colors.navy : colors.faint

        function onPress() {
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true })
          if (!focused && !event.defaultPrevented) {
            Haptics.selectionAsync().catch(() => undefined)
            navigateToTab(route.key)
          }
        }

        return (
          <Pressable
            key={route.key}
            role="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={
              options.tabBarAccessibilityLabel ??
              (badge !== undefined ? `${label}, ${badge} unread` : label)
            }
            onPress={onPress}
            onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
            style={styles.item}
          >
            <View
              style={[
                styles.iconWrap,
                !center && focused && styles.iconOn,
                center && styles.centerKey,
                center && { boxShadow: focused ? shadows.primaryPressed : shadows.primary },
              ]}
            >
              <Icon size={center ? 24 : 22} color={center ? (focused ? colors.goldHi : colors.onNavy) : tint} />
              {badge !== undefined && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text
              style={[styles.label, { color: focused ? colors.text : colors.faint }, focused && styles.labelOn]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    boxShadow: shadows.bar,
    paddingHorizontal: 6,
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: "center", gap: 3 },
  iconWrap: {
    height: 32,
    width: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  iconOn: { backgroundColor: colors.navyTint },
  centerKey: {
    width: 52,
    height: 32,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.navyLo,
    backgroundColor: colors.navy,
  },
  label: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 15 },
  labelOn: { fontFamily: fonts.semibold },
  badge: {
    position: "absolute",
    top: -2,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.red,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.surface,
  },
  badgeText: { color: "#fff", fontFamily: fonts.bold, fontSize: 10, lineHeight: 12 },
})
