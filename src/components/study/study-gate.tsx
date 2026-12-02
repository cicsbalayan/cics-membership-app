import type { ComponentType } from "react"

import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { colors } from "@/theme"

/**
 * Study screens follow the council's "Study helper" switch. The helper runs
 * on the phone with the student's own keys, so the app is what enforces it:
 * when it's off, these screens show the council's message instead, which
 * also unmounts (and stops) any chat in progress.
 */
export function withStudyFlag<P extends object>(Inner: ComponentType<P>) {
  return function StudyFlagGate(props: P) {
    const { flags } = useFlags()
    if (!flags.study.enabled) return <StudyPaused message={flags.study.message ?? ""} />
    return <Inner {...props} />
  }
}

function StudyPaused({ message }: { message: string }) {
  return (
    <Screen>
      <ScreenHeader title="Study" />
      <Panel tone="warning">
        <Heading style={{ color: colors.amber }}>Paused by the council</Heading>
        <Body style={{ color: colors.text }}>{message}</Body>
      </Panel>
    </Screen>
  )
}
