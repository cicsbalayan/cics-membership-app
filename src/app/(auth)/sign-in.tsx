import { Link } from "expo-router"
import { useState } from "react"
import { StyleSheet, Text } from "react-native"

import { BrandHero } from "@/components/brand-hero"
import { Field } from "@/components/field"
import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { Body } from "@/components/text"
import { authClient } from "@/lib/auth-client"
import { SCHOOL_EMAIL_DOMAIN } from "@/lib/config"
import { colors, fonts } from "@/theme"

export default function SignInScreen() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function signIn() {
    setError(null)
    if (!email.trim() || !password) {
      setError("Enter your school email and password.")
      return
    }
    setLoading(true)
    const { error } = await authClient.signIn.email({
      email: email.trim().toLowerCase(),
      password,
    })
    setLoading(false)
    // On success the session updates and the root layout opens the app.
    if (error) setError(error.message ?? "Couldn't sign in. Try again.")
  }

  return (
    <Screen>
      <BrandHero subtitle="Your CICS membership and digital member ID, in your pocket." />
      <HudPanel>
        <Field
          label="School email"
          placeholder={`23-12345@${SCHOOL_EMAIL_DOMAIN}`}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          returnKeyType="next"
        />
        <Field
          label="Password"
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={signIn}
        />
        {error && <Body style={styles.error}>{error}</Body>}
        <NeonButton label="Sign in" onPress={signIn} loading={loading} />
      </HudPanel>
      <Body style={styles.switch}>
        New to the app?{" "}
        <Link href="/sign-up" style={styles.link}>
          <Text>Create an account</Text>
        </Link>
      </Body>
    </Screen>
  )
}

const styles = StyleSheet.create({
  error: { color: colors.rose, fontSize: 14 },
  switch: { textAlign: "center" },
  link: { color: colors.cyan, fontFamily: fonts.semibold },
})
