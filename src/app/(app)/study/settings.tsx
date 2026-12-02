import { StyleSheet, Switch, View } from "react-native"

import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { AiSetup } from "@/components/study/ai-setup"
import { AppsSetup } from "@/components/study/apps-setup"
import { withStudyFlag } from "@/components/study/study-gate"
import { Body, Heading, Label } from "@/components/text"
import { useStudy } from "@/lib/study/store"
import { colors } from "@/theme"

export default withStudyFlag(StudySettingsScreen)

function StudySettingsScreen() {
  const { prefs, setPrefs } = useStudy()
  return (
    <Screen>
      <ScreenHeader
        title="Study settings"
        subtitle="Your keys stay on this phone, tied to your account, and are removed when you sign out."
      />
      <AiSetup />
      <AppsSetup />
      <Panel>
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 2 }}>
            <Heading style={{ fontSize: 16 }}>Ask before changes</Heading>
            <Body style={{ fontSize: 14, lineHeight: 19 }}>
              The helper reads on its own, but asks you before it creates, sends, edits or deletes anything.
            </Body>
          </View>
          <Switch
            value={prefs.askBeforeChanges}
            onValueChange={(v) => setPrefs({ ...prefs, askBeforeChanges: v })}
            trackColor={{ true: colors.navy, false: colors.lineStrong }}
          />
        </View>
      </Panel>
      <Label style={{ textAlign: "center" }}>
        AI replies can be wrong. Check answers before you submit them.
      </Label>
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
})
