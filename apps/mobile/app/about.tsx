import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { ABOUT } from '@web/content/about'
import { useChat } from '../src/chat/Chat'
import { useLang } from '../src/lang'
import { MOBILE, aboutText, settingsText, vaultText } from '../src/strings'
import { c, themed } from '../src/theme'
import { Button, Card, H, Icon, Notice, Row, Screen, T, s, type IconName } from '../src/ui'

export default function About() {
  const { lang, t, draft } = useLang()
  const a = ABOUT[lang]
  const w = aboutText(lang)
  const m = MOBILE[lang]
  const { openChat } = useChat()
  // The privacy paragraph, one sentence per line so it is easier to read and to hear.
  const privacy = m.privacy.split(/(?<=[.።])\s+/).filter(Boolean)
  const line = (icon: IconName, text: string, color?: string) => (
    <View key={text} style={st.point}>
      <Icon name={icon} size={18} color={color ?? c.primary} />
      <T style={s.grow}>{text}</T>
    </View>
  )

  return (
    <Screen back title={a.heading}>
      <Card style={st.hero}>
        <View style={st.mark}><Icon name="heart-outline" size={30} color={c.onPrimary} /></View>
        <T style={st.intro}>{a.intro}</T>
      </Card>

      <H>{w.can}</H>
      <Row icon="call-outline" title={w.near.title} text={w.near.text} onPress={() => router.push('/help')} />
      <Row icon="location-outline" title={a.helps.services.title} text={a.helps.services.text} onPress={() => router.push('/services')} />
      <Row icon="chatbubble-outline" title={a.helps.guide.title} text={w.guide} onPress={openChat} />
      <Row icon="scale-outline" title={a.helps.rights.title} text={a.helps.rights.text} onPress={() => router.push('/rights')} />
      <Row icon="phone-portrait-outline" title={t.nav.onlineAbuse} text={w.online} onPress={() => router.push('/online')} />
      <Row icon="lock-closed-outline" title={m.vaultTitle} text={vaultText(lang).intro} onPress={() => router.push('/record')} />

      <Card>
        <H>{w.not}</H>
        {a.doesNot.map((x) => line('close-circle-outline', x, c.red))}
      </Card>
      <Card>
        <H>{a.privacyHeading}</H>
        {privacy.map((x) => line('shield-checkmark-outline', x))}
      </Card>
      <Card>
        <H>{w.know}</H>
        {w.notes.map((x) => line('information-circle-outline', x))}
      </Card>
      {draft ? <Notice>{t.languagePending}</Notice> : null}
      <Row icon="settings-outline" title={settingsText(lang).title} text={w.settings} onPress={() => router.push('/settings')} />
      <T style={[s.strong, st.centre]}>{a.urgent}</T>
      <Button kind="danger" icon="call" title={t.getHelp} onPress={() => router.push('/help')} />
    </Screen>
  )
}

const st = themed(() => StyleSheet.create({
  hero: { alignItems: 'center', backgroundColor: c.tint, paddingVertical: 20, gap: 12 },
  mark: { width: 60, height: 60, borderRadius: 30, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  intro: { textAlign: 'center', fontSize: 17, lineHeight: 26 },
  point: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  centre: { textAlign: 'center' },
}))
