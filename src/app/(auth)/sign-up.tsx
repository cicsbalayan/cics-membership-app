import { Link } from "expo-router"
import { useState } from "react"
import { StyleSheet, Text } from "react-native"

import { BrandHero } from "@/components/brand-hero"
import { Field } from "@/components/field"
import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { Body, Readout } from "@/components/text"
import { authClient } from "@/lib/auth-client"
import { SCHOOL_EMAIL_DOMAIN } from "@/lib/config"
import { useFlags } from "@/lib/flags"
import { colors, fonts } from "@/theme"

export default function SignUpScreen() {
  const { flags } = useFlags()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const normalized = email.trim().toLowerCase()
  const emailError =
    normalized && !normalized.endsWith(`@${SCHOOL_EMAIL_DOMAIN}`)
      ? `Use your @${SCHOOL_EMAIL_DOMAIN} school email.`
      : undefined
  const confirmError =
    confirm && confirm !== password ? "Passwords don't match." : undefined

  async function signUp() {
    setError(null)
    if (name.trim().length < 2) return setError("Enter your name.")
    if (!normalized || emailError) return setError(emailError ?? "Enter your school email.")
    if (password.length < 8) return setError("Use at least 8 characters for your password.")
    if (password !== confirm) return setError("Passwords don't match.")

    setLoading(true)
    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: normalized,
      password,
    })
    setLoading(false)
    if (error) setError(error.message ?? "Couldn't create your account. Try again.")
  }

  return (
    <Screen>
      <BrandHero subtitle="Create your account with your BatStateU school email." />
      {!flags.signUps.enabled ? (
        <HudPanel accent={colors.amber}>
          <Readout style={{ color: colors.amber }}>Sign-ups closed</Readout>
          <Body style={{ color: colors.text }}>{flags.signUps.message}</Body>
        </HudPanel>
      ) : (
        <HudPanel>
          <Field
            label="Name"
            placeholder="Juan Dela Cruz"
            value={name}
            onChangeText={setName}
            autoComplete="name"
            textContentType="name"
          />
          <Field
            label="School email"
            placeholder={`23-12345@${SCHOOL_EMAIL_DOMAIN}`}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="username"
            error={emailError}
          />
          <Field
            label="Password"
            placeholder="At least 8 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <Field
            label="Confirm password"
            placeholder="Type it again"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            error={confirmError}
            returnKeyType="go"
            onSubmitEditing={signUp}
          />
          {error && <Body style={styles.error}>{error}</Body>}
          <NeonButton label="Create account" onPress={signUp} loading={loading} />
        </HudPanel>
      )}
      <Body style={styles.switch}>
        Already have an account?{" "}
        <Link href="/sign-in" style={styles.link}>
          <Text>Sign in</Text>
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
