import * as Haptics from "expo-haptics"
import type { BottomTabBarProps } from "expo-router/tabs"
import type { ComponentType } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { BellIcon, GridIcon, HomeIcon, IdIcon, UserIcon } from "@/components/icons"
import { colors, fonts, glow } from "@/theme"

const icons: Record<string, ComponentType<{ size?: number; color?: string }>> = {
  index: HomeIcon,
  services: GridIcon,
  card: IdIcon,
  notifications: BellIcon,
  profile: UserIcon,
}

/** The app's bottom navigation, drawn as a HUD strip. The digital ID sits in the middle. */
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
        const tint = focused ? colors.cyan : colors.faint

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
            <View style={[styles.indicator, focused && [styles.indicatorOn, glow(colors.cyan, 8)]]} />
            <View
              style={[
                styles.iconWrap,
                center && styles.centerWrap,
                center && focused && [styles.centerOn, glow(colors.cyan, 12)],
              ]}
            >
              <Icon size={center ? 24 : 22} color={center && focused ? colors.ink : tint} />
              {badge !== undefined && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, { color: focused ? colors.text : colors.faint }]} numberOfLines={1}>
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
    backgroundColor: "rgba(9, 14, 36, 0.97)",
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 6,
  },
  item: { flex: 1, alignItems: "center", gap: 4, paddingTop: 0 },
  indicator: { width: 26, height: 2, borderRadius: 1, marginBottom: 6 },
  indicatorOn: { backgroundColor: colors.cyan },
  iconWrap: { height: 30, minWidth: 30, alignItems: "center", justifyContent: "center" },
  centerWrap: {
    width: 46,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "rgba(92, 225, 255, 0.06)",
  },
  centerOn: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  label: { fontFamily: fonts.semibold, fontSize: 10.5, letterSpacing: 0.6 },
  badge: {
    position: "absolute",
    top: -3,
    right: -8,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.rose,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.room,
  },
  badgeText: { color: "#fff", fontFamily: fonts.bold, fontSize: 9.5, lineHeight: 11 },
})
