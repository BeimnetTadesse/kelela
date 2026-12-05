import data from '@webpublic/emergency-data.json'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { EN } from '@web/emergency/locales/en'
import am from '@web/emergency/locales/am'
import ar from '@web/emergency/locales/ar'
import om from '@web/emergency/locales/om'
import ti from '@web/emergency/locales/ti'
import { numbersForCard, telHref, todayISO, type Card as Group, type EmergencyData } from '@web/emergency/logic'
import { useLang } from '../src/lang'
import NearMe from '../src/NearMe'
import { c, themed } from '../src/theme'
import { Card, H, Icon, Muted, Notice, Screen, T, s } from '../src/ui'

// Works with no connection: the verified numbers are built into the app, and an expired one is hidden by date.
// Refresh with `export-emergency` on the backend, then rebuild the app.
const DATA = data as unknown as EmergencyData
const LOCALES = { am, om, ti, ar }
const norm = (x: string) => x.replace(/\s+/g, ' ').trim()

export default function Help() {
  const { lang } = useLang()
  const today = todayISO()
  // The emergency page's own lines and their draft translations, matched by position.
  const tr = (start: string) => {
    const i = EN.findIndex((x) => norm(x).startsWith(start))
    return (lang !== 'en' && LOCALES[lang].texts[i]) || EN[i]
  }

  // Each number is one large tap target. A number that cannot be dialled is shown as text only.
  const numbers = (group: Group, tile = false) => numbersForCard(DATA, group, today).map((n) => {
    const href = telHref(n, today)
    const red = group !== 'talk'
    return (
      <Pressable key={n.id} accessibilityRole={href ? 'button' : 'text'} accessibilityLabel={`${n.label}: ${n.number}`} disabled={!href}
        onPress={() => href && Linking.openURL(href)} style={({ pressed }) => [tile ? st.tile : st.line, red ? st.red : st.teal, pressed && s.pressed]}>
        <Icon name="call" size={tile ? 24 : 20} color={red ? '#fff' : c.onPrimary} />
        <View style={tile ? { alignItems: 'center' } : s.grow}>
          <T style={[st.label, !red && { color: c.onPrimary }]}>{n.label}</T>
          <T style={[tile ? st.big : st.number, !red && { color: c.onPrimary }]}>{n.number}</T>
        </View>
      </Pressable>
    )
  })
  const has = (group: Group) => numbersForCard(DATA, group, today).length > 0
  const sources = [...new Set((['police', 'medical', 'talk'] as const).flatMap((g) => numbersForCard(DATA, g, today)).map((n) => `${n.label}: ${n.source}`))]

  return (
    <Screen back title={tr('Get help now')}>
      <Card style={{ borderColor: c.red, borderWidth: 2 }}>
        <H>{tr('Police: danger now')}</H>
        <T>{tr('If you are in danger right now')}</T>
        <View style={st.tiles}>
          {numbers('police', true)}
          {numbers('medical', true)}
        </View>
        {has('police') ? null : <Muted>{tr('No verified emergency number')}</Muted>}
        <View style={st.say}>
          <T style={s.strong}>{tr('What to say')}</T>
          <T>{tr('"I need help.')}</T>
        </View>
      </Card>
      <NearMe data={DATA} heading={tr('Find help near you')} />
      <Card>
        <H>{tr('Talk to a person')}</H>
        <T>{tr('You can talk to a person')}</T>
        {has('talk') ? numbers('talk') : <Muted>{tr('No verified helpline number')}</Muted>}
      </Card>
      <Card>
        <H>{tr('Medical help')}</H>
        <T>{tr('If there has been sexual violence')}</T>
        <Muted>{tr('Go to the nearest hospital')}</Muted>
      </Card>
      <Notice>{tr('Prototype, not a real service')}</Notice>
      <View>
        {sources.map((x) => <Muted key={x} style={st.source}>{x}</Muted>)}
      </View>
    </Screen>
  )
}

const st = themed(() => StyleSheet.create({
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, minHeight: 112, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8 },
  red: { backgroundColor: c.red },
  teal: { backgroundColor: c.primary },
  label: { color: '#fff', fontSize: 14, lineHeight: 20, fontWeight: '600' },
  big: { color: '#fff', fontSize: 30, lineHeight: 38, fontWeight: '800' },
  number: { color: '#fff', fontSize: 18, lineHeight: 26, fontWeight: '700' },
  say: { backgroundColor: c.redSoft, borderRadius: 12, padding: 12, gap: 4 },
  source: { fontSize: 11, lineHeight: 16 },
}))
