import { router } from 'expo-router'
import * as Speech from 'expo-speech'
import { useEffect, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Linking, Pressable, StyleSheet, Switch, View } from 'react-native'
import { ABOUT } from '@web/content/about'
import { LANGUAGES } from '@web/i18n/messages'
import { useChat } from '../src/chat/Chat'
import { useLang } from '../src/lang'
import { LockPin } from '../src/lock/LockSettings'
import { DEFAULTS, type Prefs } from '../src/prefs'
import { lockNow } from '../src/quickExit'
import { lockText, settingsText } from '../src/strings'
import { c, themed } from '../src/theme'
import { Button, Icon, Muted, Notice, Screen, T, s, type IconName } from '../src/ui'

// Grouped list, like the settings screens people already know. Each whole row is one control, so a screen
// reader says its name and state together.
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <T accessibilityRole="header" style={st.heading}>{title}</T>
      <View style={st.group}>{children}</View>
    </View>
  )
}
function Line({ icon, label, note, role, checked, onPress, children }: { icon?: IconName; label: string; note?: string; role: 'button' | 'radio' | 'switch'; checked?: boolean; onPress: () => void; children?: ReactNode }) {
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={note ? `${label}. ${note}` : label} accessibilityState={role === 'button' ? undefined : { checked: !!checked }}
      onPress={onPress} style={({ pressed }) => [st.line, pressed && s.pressed]}>
      {icon ? <Icon name={icon} color={c.muted} /> : null}
      <View style={s.grow}>
        <T>{label}</T>
        {note ? <Muted>{note}</Muted> : null}
      </View>
      {children}
    </Pressable>
  )
}
const Radio = ({ on }: { on: boolean }) => <Icon name={on ? 'radio-button-on' : 'radio-button-off'} color={on ? c.primary : c.muted} />

export default function Settings() {
  const { lang, setLang, t, draft, prefs, setPrefs } = useLang()
  const w = settingsText(lang)
  const k = lockText(lang)
  const { clearChat } = useChat()
  const [reader, setReader] = useState(false)
  const [done, setDone] = useState('')

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setReader, () => undefined)
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setReader)
    return () => { sub.remove(); Speech.stop() }
  }, [])

  const toggle = (key: 'contrast' | 'bold' | 'reduceMotion' | 'autoRead' | 'remember' | 'shakeLock', icon: IconName, label: string, note?: string) => (
    <Line icon={icon} label={label} note={note} role="switch" checked={prefs[key]} onPress={() => setPrefs({ [key]: !prefs[key] } as Partial<Prefs>)}>
      <View importantForAccessibility="no-hide-descendants" pointerEvents="none">
        <Switch value={prefs[key]} trackColor={{ true: c.primary, false: c.field }} thumbColor={prefs[key] ? c.onPrimary : '#ffffff'} />
      </View>
    </Line>
  )
  const choose = <V,>(options: [V, string][], now: V, pick: (v: V) => void) => options.map(([value, label]) => (
    <Line key={String(value)} label={label} role="radio" checked={now === value} onPress={() => pick(value)}><Radio on={now === value} /></Line>
  ))
  const sub = (label: string) => <T style={st.sub}>{label}</T>

  return (
    <Screen back title={w.title}>
      <Group title={w.language}>
        {choose(LANGUAGES.map((l) => [l.code, l.name] as [typeof l.code, string]), lang, setLang)}
      </Group>
      {draft ? <Notice>{t.languagePending}</Notice> : null}

      <Group title={w.appearance}>
        {choose<Prefs['theme']>([['system', w.theme.system], ['light', w.theme.light], ['dark', w.theme.dark]], prefs.theme, (theme) => setPrefs({ theme }))}
        {toggle('contrast', 'contrast-outline', w.contrast)}
      </Group>

      <Group title={w.reading}>
        {sub(w.textSize)}
        {choose<Prefs['scale']>([[1, w.sizes.normal], [1.15, w.sizes.large], [1.3, w.sizes.larger]], prefs.scale, (scale) => setPrefs({ scale }))}
        {toggle('bold', 'text-outline', w.bold)}
        {toggle('reduceMotion', 'pause-circle-outline', w.motion)}
      </Group>

      <Group title={w.reader}>
        <View style={st.text}>
          <T style={s.strong} accessibilityLiveRegion="polite">{reader ? w.readerOn : w.readerOff}</T>
          <Muted>{w.readerHelp}</Muted>
          <Button kind="secondary" icon="accessibility-outline" title={w.readerOpen} onPress={() => { Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS').catch(() => Linking.openSettings()) }} />
        </View>
      </Group>

      <Group title={w.voice}>
        {toggle('autoRead', 'volume-high-outline', w.autoRead, w.autoReadNote)}
        {sub(w.speed)}
        {choose<Prefs['speechRate']>([[0.75, w.speeds.slow], [1, w.speeds.normal], [1.25, w.speeds.fast]], prefs.speechRate, (speechRate) => setPrefs({ speechRate }))}
        <Line icon="play-circle-outline" label={w.test} role="button" onPress={() => { Speech.stop(); Speech.speak(w.sample, { language: lang === 'am' ? 'am-ET' : 'en-US', rate: prefs.speechRate }) }} />
      </Group>

      <Group title={k.title}>
        {toggle('shakeLock', 'phone-portrait-outline', k.on, k.onNote)}
        {prefs.shakeLock ? sub(k.sensitivity) : null}
        {prefs.shakeLock ? choose<Prefs['shakeLevel']>([['high', k.levels.high], ['medium', k.levels.medium], ['low', k.levels.low]], prefs.shakeLevel, (shakeLevel) => setPrefs({ shakeLevel })) : null}
        <Line icon="eye-off-outline" label={k.hide} note={k.how} role="button" onPress={lockNow} />
        <LockPin />
        <View style={st.text}><Muted>{k.limits}</Muted></View>
      </Group>

      <Group title={w.privacy}>
        <Line icon="shield-checkmark-outline" label={w.permissions} note={w.permissionsNote} role="button" onPress={() => { Linking.openSettings() }} />
        <Line icon="trash-outline" label={w.clearChat} role="button" onPress={() => { clearChat(); setDone(w.cleared) }} />
        <Line icon="lock-closed-outline" label={w.record} note={w.recordNote} role="button" onPress={() => router.push('/record')} />
        {toggle('remember', 'save-outline', w.remember, w.rememberNote)}
      </Group>
      {done ? <View accessibilityLiveRegion="polite"><Notice>{done}</Notice></View> : null}

      <Group title={w.about}>
        <Line icon="information-circle-outline" label={ABOUT[lang].nav} role="button" onPress={() => router.push('/about')} />
      </Group>
      <Button kind="secondary" title={w.reset} onPress={() => { setPrefs(DEFAULTS); setLang('en') }} />
    </Screen>
  )
}

const st = themed(() => StyleSheet.create({
  heading: { fontSize: 14, fontWeight: '700', color: c.muted, paddingHorizontal: 4 },
  group: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line },
  sub: { fontSize: 13, fontWeight: '600', color: c.muted, paddingHorizontal: 16, paddingTop: 12 },
  text: { padding: 16, gap: 10 },
}))
