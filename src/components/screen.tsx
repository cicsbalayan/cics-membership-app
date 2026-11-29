import type { ReactNode } from "react"
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { GridBackdrop } from "@/components/grid-backdrop"
import { OfflineBanner } from "@/components/offline-banner"
import { colors, space } from "@/theme"

export function Screen({
  children,
  scroll = true,
  refreshControl,
}: {
  children: ReactNode
  scroll?: boolean
  refreshControl?: React.ReactElement<RefreshControlProps>
}) {
  return (
    <View style={styles.root}>
      <GridBackdrop />
      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          style={styles.safe}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {scroll ? (
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              refreshControl={refreshControl}
              showsVerticalScrollIndicator={false}
            >
              <OfflineBanner />
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.content, styles.safe]}>
              <OfflineBanner />
              {children}
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.room },
  safe: { flex: 1 },
  content: {
    paddingHorizontal: space.lg + 4,
    paddingTop: space.md,
    paddingBottom: space.xxl * 2,
    gap: space.lg,
  },
})
